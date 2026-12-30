import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, useDeferredValue } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { useForumStore } from '../../store/useForumStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useActiveTeamStore } from '../../store/useActiveTeamStore';
import { useFirestoreTeamsStore } from '../../store/useFirestoreTeamsStore';
import { useBattlesStore } from '../../store/useBattlesStore';
import { confirmAction } from '../../store/useConfirmStore';
import { useTranslation } from '../../hooks/useTranslation';
import { useComposerFocus } from '../../hooks/useComposerFocus';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import {
    FEED_SORTS,
    DEFAULT_FEED_SORT,
    FORUM_CATEGORY_IDS,
    filterTopics,
    rankTopics,
    trendingTopics,
    communityStats,
    isTopicLikedBy,
    isPinnedTopic,
    topicLastActivity,
} from '../../utils/forumRanking';
import { currentTopicUrl, shareLink } from '../../utils/forumShare';
import { backLabelFor, isForumTopicPath } from '../../utils/backNavigation';
import { pathnameOf } from '../../utils/navTrail';
import { currentBackStep } from '../../hooks/useNavTrail';
import { isDiaryTopic } from '../../utils/forumDiary';
import { isWeeklyTopic } from '../../utils/forumWeekly';
import { groupByDay, latestActivity, topicsBy } from '../../utils/forumTimeline';
import { AnchoredPopover } from '../AnchoredPopover';
import { openTrainerCard } from '../../store/useTrainerCardStore';
import {
    ThreadCard,
    ThreadDetail,
    ForumHeader,
    ForumSidebar,
    ForumDrawer,
    ForumRooms,
    ForumSupportCard,
    TopicCreateModal,
    ThreadCardSkeleton,
} from '../forum';
import { LightbulbIcon, PokeballIcon } from '../icons';
import { TeamOfTheWeek } from '../forum/TeamOfTheWeek';
import { useTournamentData } from '../../hooks/useTournamentData';
import { teamOfTheWeek } from '../../utils/teamOfTheWeek';
import '../../styles/forum-view.css';

const profileFromData = (data) => {
    if (!data) return null;
    return {
        userId: data.userId || data.createdBy,
        name: data.name || data.creatorName,
        avatar: data.avatar || data.creatorAvatar,
        isShiny: data.isShiny ?? data.creatorAvatarIsShiny,
        trainerSprite: data.trainerSprite || data.creatorTrainerSprite,
        selectedBadgeId: data.selectedBadgeId || data.creatorBadgeId || null,
        frameId: data.frameId || data.creatorFrameId || null,
        titleId: data.titleId || data.creatorTitleId || null,
    };
};

// The rooms' order above the feed: the day's, the week's, then the chats.
const roomRank = (topic) => (isDiaryTopic(topic) ? 0 : isWeeklyTopic(topic) ? 1 : 2);

// Where the feed was scrolled when a post was opened. Module scope, because
// the feed unmounts while a post is open; coming back lands where you left
// (Reddit does), instead of at the top of the list every time.
let savedFeedScroll = 0;

// A half-written reply survives switching topics and leaving the forum: one
// draft per topic in sessionStorage (2026-11-04). Blocked storage just means
// no draft is kept.
const DRAFT_PREFIX = 'ptb:forumDraft:';
const readDraft = (topicId) => {
    if (!topicId) return '';
    try { return window.sessionStorage.getItem(DRAFT_PREFIX + topicId) || ''; } catch { return ''; }
};
const writeDraft = (topicId, text) => {
    if (!topicId) return;
    try {
        if (text) window.sessionStorage.setItem(DRAFT_PREFIX + topicId, text);
        else window.sessionStorage.removeItem(DRAFT_PREFIX + topicId);
    } catch { /* blocked storage */ }
};

// Feed filters live in the URL next to ?topic=, so Back, refresh and a shared
// link all keep them. Defaults are left out of the URL.
const PARAM_DEFAULTS = { sort: DEFAULT_FEED_SORT, cat: 'all', q: '' };

// Hands children one object whose functions never change identity but always
// call the latest closure — memoised rows stay memoised.
function useStableActions(actions) {
    const latest = useRef(actions);
    latest.current = actions;
    const names = Object.keys(actions).join('|');
    return useMemo(
        () => Object.fromEntries(names.split('|').map((name) => [name, (...args) => latest.current[name](...args)])),
        [names],
    );
}

export function FeedView({ showToast, navigate }) {
    const { t, language } = useTranslation();

    const {
        topics,
        currentTopicId,
        messages,
        isInitialLoadingTopics,
        isInitialLoadingMessages,
        setCurrentTopicId,
        initTopicsListener,
        cleanupTopicsListener,
        createTopic,
        sendMessage,
        toggleMessageLike,
        toggleTopicLike,
        deleteMessage,
        deleteTopic,
        hasOlderMessages,
        loadOlderMessages,
    } = useForumStore(useShallow((s) => ({
        topics: s.topics, currentTopicId: s.currentTopicId, messages: s.messages,
        isInitialLoadingTopics: s.isInitialLoadingTopics, isInitialLoadingMessages: s.isInitialLoadingMessages,
        setCurrentTopicId: s.setCurrentTopicId, initTopicsListener: s.initTopicsListener,
        cleanupTopicsListener: s.cleanupTopicsListener, createTopic: s.createTopic, sendMessage: s.sendMessage,
        toggleMessageLike: s.toggleMessageLike, toggleTopicLike: s.toggleTopicLike,
        deleteMessage: s.deleteMessage, deleteTopic: s.deleteTopic,
        hasOlderMessages: s.hasOlderMessages, loadOlderMessages: s.loadOlderMessages,
    })));

    // Selectors, not whole stores: a bare useAuthStore()/useActiveTeamStore()
    // re-rendered the forum on every unrelated store tick (2026-10-14).
    const { userId, isAdmin } = useAuthStore(useShallow((s) => ({ userId: s.userId, isAdmin: s.isAdmin })));
    const savedTeams = useFirestoreTeamsStore((s) => s.savedTeams);
    const { currentTeam, teamName } = useActiveTeamStore(useShallow((s) => ({
        currentTeam: s.currentTeam, teamName: s.teamName,
    })));

    // The open topic lives in the URL (/feed?topic=<id>), not only in the
    // store: before 2026-10-14 a shared "topic link" was plain /feed, Back
    // left the forum instead of closing the thread, and arriving from Home
    // opened whatever topic the Home preview had selected. Opening pushes a
    // history entry (Back closes it); the store follows the URL.
    const [searchParams, setSearchParams] = useSearchParams();
    const routerNavigate = useNavigate();
    const topicParam = searchParams.get('topic') || null;
    const commentParam = searchParams.get('c') || null;
    const sortParam = searchParams.get('sort');
    const sortBy = FEED_SORTS.includes(sortParam) ? sortParam : DEFAULT_FEED_SORT;
    const catParam = searchParams.get('cat');
    const selectedCategory = FORUM_CATEGORY_IDS.includes(catParam) ? catParam : 'all';
    const searchQuery = searchParams.get('q') || '';
    const deferredQuery = useDeferredValue(searchQuery);
    const feedScrollRef = useRef(null);

    const setTopicInUrl = useCallback((id, { replace = false } = {}) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (id) next.set('topic', id); else next.delete('topic');
            next.delete('c');
            return next;
        }, { replace });
    }, [setSearchParams]);

    const setFeedParam = useCallback((key, value) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (!value || value === PARAM_DEFAULTS[key]) next.delete(key); else next.set(key, value);
            return next;
        }, { replace: true });
    }, [setSearchParams]);

    // Local UI state
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createPreset, setCreatePreset] = useState(null);
    // The forum's map on a phone (ForumDrawer); a desktop has it as a column.
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const closeMenu = useCallback(() => setIsMenuOpen(false), []);
    const [replyText, setReplyText] = useState('');
    const [attachedTeam, setAttachedTeam] = useState(null);
    const [replyingTo, setReplyingTo] = useState(null);
    // "Avalie meu time" (2026-11-06): the verdict this comment carries.
    const [rating, setRating] = useState(null);
    const [hoveredSlot, setHoveredSlot] = useState(null);
    const popoverRef = useRef(null);

    const { composerRef, focusComposer } = useComposerFocus();

    const [isSending, setIsSending] = useState(false);
    const sendingRef = useRef(false);
    const topicParamRef = useRef(topicParam);
    topicParamRef.current = topicParam;

    // The URL drives the store; a different topic opens with its own draft.
    useEffect(() => {
        if (topicParam !== (currentTopicId || null)) setCurrentTopicId(topicParam);
        setReplyingTo(null);
        setAttachedTeam(null);
        setReplyText(readDraft(topicParam));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the URL drives the store, not the reverse
    }, [topicParam]);

    // Today's Diário do dia exists once anyone signed in opens the forum, so
    // it heads the feed before the first result is shared.
    useEffect(() => {
        if (!userId) return;
        useForumStore.getState().ensureDiary();
        useForumStore.getState().ensureWeekly();
    }, [userId]);

    useEffect(() => {
        initTopicsListener();
        return () => {
            cleanupTopicsListener();
        };
    }, [initTopicsListener, cleanupTopicsListener]);

    const activeTopic = useMemo(() => {
        if (!currentTopicId) return null;
        return topics.find((tp) => tp.id === currentTopicId) || null;
    }, [topics, currentTopicId]);
    const isThreadOpen = !!activeTopic;

    useDocumentMeta({
        title: activeTopic ? activeTopic.title : 'Community Feed & Forum',
        description: activeTopic?.bodyPreview || 'Join discussions, share Pokémon teams, and discuss competitive strategies.',
        // Same canonical the server gives a shared topic (api/render-meta.js).
        path: isThreadOpen ? `/feed?topic=${encodeURIComponent(currentTopicId)}` : '/feed',
        override: isThreadOpen,
    });

    // Ranking, trending and the community figures, all from the one topics
    // stream. `now` is read here so Hot re-ranks whenever a topic moves.
    const { pinned, rows, trending, stats, categoryCounts, pinnedRooms, feedbackRoom, latest, now: rankedAt } = useMemo(() => {
        const now = Date.now();
        const filtered = filterTopics(topics, { category: selectedCategory, query: deferredQuery });
        const ranked = rankTopics(filtered, sortBy, now);
        const hot = trendingTopics(topics, now);
        const counts = { all: topics.length };
        for (const tp of topics) counts[tp.category] = (counts[tp.category] || 0) + 1;
        return {
            ...ranked,
            now,
            trending: hot,
            // The explorer's other clock: the same topics by their last reply.
            latest: latestActivity(topics, { now }),
            stats: communityStats(topics, now),
            categoryCounts: counts,
            // The explorer's rooms ignore the feed's filters: they are always one click away.
            // `filter(isPinnedTopic)` handed the array index in as `now`, so today's
            // Diário and the week's Torneio were never "today" and never listed
            // (2026-11-09). Today's diary first, then the week's, then the chats.
            // 2026-11-10 (Enzo): the week's Torneio left the rooms for Feedback;
            // it is a row in the feed now (feedRows below).
            pinnedRooms: topics.filter((tp) => isPinnedTopic(tp, now) && !isWeeklyTopic(tp))
                .sort((a, b) => roomRank(a) - roomRank(b) || topicLastActivity(b) - topicLastActivity(a)),
            feedbackRoom: (() => {
                const list = topics.filter((tp) => tp.category === 'feedback');
                const last = list.reduce((max, tp) => Math.max(max, topicLastActivity(tp)), 0);
                return { count: list.length, lastActivityAt: last ? new Date(last).toISOString() : null };
            })(),
        };
    }, [topics, selectedCategory, deferredQuery, sortBy]);

    // The top of an unfiltered feed: the week's most liked team, else a
    // tournament pick (utils/teamOfTheWeek.js) — a quiet week never reads as
    // an empty forum.
    const { teams: tournamentTeams } = useTournamentData();
    const weeklyTeam = useMemo(() => teamOfTheWeek(topics, tournamentTeams), [topics, tournamentTeams]);

    const ownTopics = useMemo(() => topicsBy(topics, userId), [topics, userId]);

    // Unique trainer names from active topics & messages for @mentions in TopicCreateModal.
    const forumTrainerNames = useMemo(() => {
        const seen = new Set();
        const out = [];
        for (const msg of messages) {
            const name = String(msg?.creatorName || '').trim();
            if (name && name !== 'Professor Oak' && !seen.has(name.toLowerCase())) {
                seen.add(name.toLowerCase());
                out.push(name);
            }
        }
        for (const tp of topics) {
            const name = String(tp?.creatorName || '').trim();
            if (name && name !== 'Professor Oak' && !seen.has(name.toLowerCase())) {
                seen.add(name.toLowerCase());
                out.push(name);
            }
        }
        return out;
    }, [topics, messages]);

    // The team the rail offers to share: the one being built, else the newest saved.
    const featuredTeam = useMemo(() => {
        if (currentTeam && currentTeam.length > 0) {
            return { name: teamName || 'Active Team', pokemons: currentTeam };
        }
        return savedTeams?.[0] || null;
    }, [currentTeam, teamName, savedTeams]);

    // `?compose=team` (the builder's "Forum" share button): open the composer
    // with the team being built attached, once, then drop the param so Back
    // or a refresh does not open it again.
    const composeRequest = searchParams.get('compose');
    useEffect(() => {
        if (composeRequest !== 'team') return;
        if (featuredTeam) openCreate({ team: featuredTeam, category: 'teams' });
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete('compose');
            return next;
        }, { replace: true });
        // openCreate is a plain function remade each render; the request is the trigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [composeRequest]);

    // Back to the feed lands where the user left it.
    useLayoutEffect(() => {
        if (!isThreadOpen && feedScrollRef.current) feedScrollRef.current.scrollTop = savedFeedScroll;
    }, [isThreadOpen]);

    const hrefFor = useCallback((id) => {
        const next = new URLSearchParams(searchParams);
        next.set('topic', id);
        next.delete('c');
        return `/feed?${next.toString()}`;
    }, [searchParams]);

    // ── Feed actions ───────────────────────────────────────────────────────
    const prepareOpen = () => {
        if (feedScrollRef.current) savedFeedScroll = feedScrollRef.current.scrollTop;
        // .app-shell__content is the page scroller on some layouts.
        document.querySelector('.app-shell__content')?.scrollTo({ top: 0 });
    };

    const notifyShare = (result) => {
        if (result === 'copied') showToast?.(t('forum.linkCopied'), 'success');
        else if (result === 'failed') showToast?.(t('forum.shareFailed'), 'error');
    };

    const rowActions = useStableActions({
        beforeOpen: () => prepareOpen(),
        open: (id) => { prepareOpen(); setTopicInUrl(id); },
        like: (id) => toggleTopicLike(id),
        share: async (topic) => notifyShare(await shareLink({
            title: topic.title,
            text: (topic.bodyPreview || '').slice(0, 120),
            url: currentTopicUrl(topic.id),
        })),
        openProfile: (data) => openProfile(data),
    });

    // Back leaves the post for wherever it was opened from — the list, Jogos,
    // the Home — and says so. The "Fórum" crumb always means the list.
    const threadBack = currentBackStep();
    const handleThreadBack = () => {
        const step = currentBackStep();
        if (step) routerNavigate(step.steps);
        else setTopicInUrl(null, { replace: true });
    };
    const handleOpenFeed = () => {
        const step = currentBackStep();
        if (step && pathnameOf(step.path) === '/feed' && !isForumTopicPath(step.path)) routerNavigate(step.steps);
        else setTopicInUrl(null, { replace: !step });
    };

    // A sort or category picked in the explorer. From inside a post it means
    // "show me the feed like this": the post closes, as a new history entry so
    // Back returns to it.
    const selectFeedFilter = (key, value) => {
        if (!topicParam) {
            setFeedParam(key, value);
            return;
        }
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (!value || value === PARAM_DEFAULTS[key]) next.delete(key); else next.set(key, value);
            next.delete('topic');
            next.delete('c');
            return next;
        });
    };

    const openCreate = (preset = null) => {
        setCreatePreset(preset);
        setIsCreateModalOpen(true);
    };

    // The store announces the new post (with an "open" action); here we just go there.
    // A failure throws, so the dialog stays open with the draft and says so.
    const handleCreateTopicSubmit = async ({ title, category, text, attachedTeam: team }) => {
        const id = await createTopic(title, category, text, team);
        if (!id) throw new Error('topic-create-failed');
        setTopicInUrl(id);
    };

    // ── Thread actions ─────────────────────────────────────────────────────
    // No toast on success: the new comment appears in the thread and the view
    // scrolls to it — the change already has a place on screen.
    //
    // The composer empties on the tap and Send locks until the server answers
    // (2026-11-04): the text used to stay put with Send live, and a second tap
    // during a slow write posted the comment twice. A failure puts the draft
    // back and offers Retry.
    const sendDraft = async (draft) => {
        if (sendingRef.current) return;
        sendingRef.current = true;
        setIsSending(true);
        const here = topicParamRef.current === draft.topicId;
        if (here) {
            setReplyText('');
            setAttachedTeam(null);
            setReplyingTo(null);
        }
        writeDraft(draft.topicId, '');
        const success = await sendMessage(draft.topicId, draft.text, draft.team, draft.replyTo, draft.rating ? { rating: draft.rating } : {}, { notifyError: false });
        if (success && draft.rating) setRating(null);
        sendingRef.current = false;
        setIsSending(false);
        if (success) return;
        writeDraft(draft.topicId, draft.text);
        if (topicParamRef.current === draft.topicId) {
            setReplyText((current) => current || draft.text);
            setAttachedTeam((current) => current || draft.team);
            setReplyingTo((current) => current || draft.replyTo);
        }
        showToast?.(t('toast.messageSendError'), 'error', {
            actions: [{ label: t('toast.retry'), onClick: () => sendDraft(draft) }],
        });
    };

    const handleSendMessageSubmit = (e) => {
        if (e) e.preventDefault();
        if (sendingRef.current) return;
        if (!replyText.trim() && !attachedTeam && !rating) return;
        sendDraft({ topicId: currentTopicId, text: replyText, team: attachedTeam, replyTo: replyingTo, rating });
    };

    const handlePostBattleInvite = async (mode) => {
        const battleId = await useBattlesStore.getState().createPublicInvite({ mode });
        if (!battleId) return;
        const posted = await sendMessage(currentTopicId, replyText, null, replyingTo, {
            battleInvite: { battleId, mode },
        });
        if (posted) {
            setReplyText('');
            setReplyingTo(null);
            writeDraft(currentTopicId, '');
        }
    };

    // Import team to Builder. The store's importer rebuilds each member from its
    // full record with its own instance id and reports the outcome itself; this
    // used to copy the posted members straight in, sharing whatever ids (or no
    // ids) the post carried.
    const handleImportTeam = async (sharedTeam) => {
        if (!sharedTeam || !sharedTeam.pokemons) return;
        const loaded = await useActiveTeamStore.getState().importTeam(sharedTeam);
        if (loaded) navigate('/builder');
    };

    // The trainer card (useTrainerCardStore, AppLayout). Inside a thread it
    // lists the teams this trainer shared there, ready to import.
    const openProfile = (data) => {
        const profile = profileFromData(data);
        if (!profile?.userId) return;
        if (!currentTopicId) {
            openTrainerCard(profile);
            return;
        }
        const teams = new Map();
        messages.forEach((msg) => {
            if (msg.createdBy === profile.userId && msg.sharedTeam) teams.set(msg.sharedTeam.name, msg.sharedTeam);
        });
        openTrainerCard(profile, { sharedTeams: [...teams.values()], onImport: handleImportTeam });
    };

    // Jump to a comment and flash it — the landing spot of a quote, a
    // permalink, or a comment of mine that just arrived.
    const scrollToMessage = (messageId) => {
        const el = document.getElementById(`forum-msg-${messageId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('is-flash');
        // Restart the highlight even if it is still running from a moment ago.
        void el.offsetWidth;
        el.classList.add('is-flash');
        setTimeout(() => el.classList.remove('is-flash'), 1600);
    };

    const handleDeleteTopic = async (topicId) => {
        const ok = await confirmAction({
            title: t('forum.deletePostTitle'),
            message: t('forum.deletePostMessage'),
            confirmText: t('forum.deleteConfirm'),
        });
        if (!ok) return;
        await deleteTopic(topicId);
        setTopicInUrl(null, { replace: true });
    };

    const messageActions = useStableActions({
        like: (messageId) => toggleMessageLike(currentTopicId, messageId),
        reply: (message) => {
            const team = message.sharedTeam;
            setReplyingTo({
                messageId: message.id,
                creatorName: message.creatorName || 'Trainer',
                textSnippet: message.text || (team ? team.name : ''),
                teamName: team?.name || null,
            });
            focusComposer();
        },
        jumpTo: scrollToMessage,
        share: async (message) => notifyShare(await shareLink({
            title: activeTopic?.title || '',
            text: (message.text || '').slice(0, 120),
            url: currentTopicUrl(currentTopicId, message.id),
        })),
        remove: async (message) => {
            const ok = await confirmAction({
                title: t('forum.deleteCommentTitle'),
                message: t('forum.deleteCommentMessage'),
                confirmText: t('forum.deleteConfirm'),
            });
            if (!ok) return;
            if (await deleteMessage(currentTopicId, message.id)) showToast?.(t('forum.commentDeleted'), 'success');
        },
        importTeam: handleImportTeam,
        openProfile: (data) => openProfile(data),
        hoverSlot: setHoveredSlot,
        react: (messageId, kind) => useForumStore.getState().setReaction(currentTopicId, messageId, kind),
        accept: (message) => useForumStore.getState().acceptAnswer(currentTopicId, message),
        report: async (message) => {
            const ok = await confirmAction({
                title: t('forum.report.title'),
                message: t('forum.report.message'),
                confirmText: t('forum.report.confirm'),
            });
            if (!ok) return;
            const done = await useForumStore.getState().reportPost(currentTopicId, message.id, 'other');
            showToast?.(t(done ? 'forum.report.done' : 'forum.report.failed'), done ? 'success' : 'error');
        },
    });

    const popoverAnchor = useMemo(() => ({ current: hoveredSlot?.ref || null }), [hoveredSlot]);

    const composerProps = {
        replyText,
        onReplyTextChange: (e) => {
            setReplyText(e.target.value);
            writeDraft(currentTopicId, e.target.value);
        },
        onSubmit: handleSendMessageSubmit,
        isSending,
        replyingTo,
        onCancelReply: () => setReplyingTo(null),
        attachedTeam,
        onAttachTeam: (team) => setAttachedTeam(team),
        onRemoveAttachedTeam: () => setAttachedTeam(null),
        onPostBattleInvite: handlePostBattleInvite,
        currentTeam,
        teamName,
        savedTeams,
        disabled: !userId,
        rating,
        onRating: setRating,
    };

    const hasFilters = !!searchQuery || selectedCategory !== 'all';

    const sidebar = (
        <ForumSidebar
            stats={stats}
            trending={trending}
            // On the unfiltered Hot feed the trending list is the feed itself.
            showTrending={isThreadOpen || sortBy !== 'hot' || hasFilters}
            currentTopicId={activeTopic?.id || null}
            hrefFor={hrefFor}
            onBeforeOpen={rowActions.beforeOpen}
            language={language}
            t={t}
        />
    );

    const renderRow = (topic, isPinned) => (
        <ThreadCard
            key={topic.id}
            topic={topic}
            href={hrefFor(topic.id)}
            liked={isTopicLikedBy(topic, userId)}
            isPinned={isPinned}
            onOpen={rowActions.open}
            onBeforeOpen={rowActions.beforeOpen}
            onLike={rowActions.like}
            onShare={rowActions.share}
            onOpenProfile={rowActions.openProfile}
            language={language}
            t={t}
        />
    );

    // The Professor's rooms are doors above the feed (ForumRooms), not rows
    // in it — unless the trainer is searching, when a matching room is just
    // another result.
    const showRooms = !searchQuery;
    // Feedback is a room too (2026-11-10): the category behind a door, second
    // after the day's Diário. Inside it waits the one support card.
    const feedbackDoor = {
        id: 'room-feedback',
        virtual: true,
        icon: LightbulbIcon,
        title: t('forum.feedbackRoom.name'),
        meta: t('forum.feedbackRoom.meta'),
        count: feedbackRoom.count,
        lastActivityAt: feedbackRoom.lastActivityAt,
        href: '/feed?cat=feedback',
    };
    // Diário do dia · Feedback · the chats: the order above the feed and in the explorer.
    const allRooms = [...pinnedRooms.filter(isDiaryTopic), feedbackDoor, ...pinnedRooms.filter((tp) => !isDiaryTopic(tp))];
    const roomsHere = showRooms
        ? (selectedCategory === 'all' ? allRooms : pinnedRooms.filter((tp) => tp.category === selectedCategory))
        : [];
    const isRoomTopic = (tp) => isPinnedTopic(tp) && !isWeeklyTopic(tp);
    const feedRows = showRooms ? rows.filter((tp) => !isRoomTopic(tp)) : [...pinned, ...rows];
    const showSupport = selectedCategory === 'feedback' && !searchQuery;
    // Above the list (or its empty state) once topics answered, on the views
    // a team belongs to: everything, or the teams category, unsearched.
    // Not on Recentes (2026-11-10): that tab is the timeline and nothing else —
    // the week's best belongs with Em alta and Top, which rank by the same votes.
    const showWeeklyTeam = !(isInitialLoadingTopics && topics.length === 0)
        && sortBy !== 'new'
        && !searchQuery && (selectedCategory === 'all' || selectedCategory === 'teams');
    const isEmpty = feedRows.length === 0;
    // Recentes is cut into the days a person thinks in — Hoje, Ontem, the
    // week… A search or a ranking by votes is one list.
    const dayGroups = sortBy === 'new' && !searchQuery ? groupByDay(feedRows, rankedAt) : null;

    const explorerProps = {
        sortBy,
        selectedCategory,
        categoryCounts,
        rooms: allRooms,
        ownTopics,
        latest,
        activeTopicId: activeTopic?.id || null,
        hrefFor,
        onSelectSort: (id) => selectFeedFilter('sort', id),
        onSelectCategory: (id) => selectFeedFilter('cat', id),
        onBeforeOpen: rowActions.beforeOpen,
        language,
        t,
    };

    return (
        <div className="forum-view">
            {/* Desktop: clean 2-column editorial layout (content | rail). Phone:
                the centre alone, with ☰ drawer for categories & rooms. */}
            <div className={`forum-workspace ${activeTopic ? 'is-thread' : 'is-feed'}`}>
                <main className="forum-center">
                    {activeTopic ? (
                        <ThreadDetail
                            topic={activeTopic}
                            messages={messages}
                            isLoading={isInitialLoadingMessages}
                            onBack={handleThreadBack}
                            backLabel={backLabelFor(threadBack?.path, language === 'pt', threadBack ? '' : t('forum.back'))}
                            onOpenFeed={handleOpenFeed}
                            onOpenProfile={(data) => openProfile(data)}
                            onDeleteTopic={handleDeleteTopic}
                            onOpenMenu={() => setIsMenuOpen(true)}
                            canDeleteTopic={isAdmin || (!!userId && activeTopic.createdBy === userId)}
                            userId={userId}
                            isAdmin={isAdmin}
                            language={language}
                            t={t}
                            composerRef={composerRef}
                            composerProps={composerProps}
                            messageActions={messageActions}
                            hasOlder={hasOlderMessages}
                            onLoadOlder={loadOlderMessages}
                            onLikeTopic={(id, opMessage) => toggleTopicLike(id, { opMessage })}
                            onReactTopic={(id, kind) => useForumStore.getState().setReaction(id, null, kind)}
                            onShareTopic={rowActions.share}
                            focusCommentId={commentParam}
                        />
                    ) : (
                        <div ref={feedScrollRef} className="forum-feed-scroll custom-scrollbar">
                            <ForumHeader
                                selectedCategory={selectedCategory}
                                onSelectCategory={(id) => setFeedParam('cat', id)}
                                categoryCounts={categoryCounts}
                                latest={latest}
                                hrefFor={hrefFor}
                                onBeforeOpen={rowActions.beforeOpen}
                                searchQuery={searchQuery}
                                onSearchChange={(value) => setFeedParam('q', value)}
                                sortBy={sortBy}
                                onSortChange={(id) => setFeedParam('sort', id)}
                                onOpenCreateTopic={() => openCreate(selectedCategory !== 'all' ? { category: selectedCategory } : null)}
                                onOpenMenu={() => setIsMenuOpen(true)}
                                isMenuOpen={isMenuOpen}
                                stats={stats}
                                language={language}
                                t={t}
                            />

                            <section
                                className={`forum-feed-list ${searchQuery !== deferredQuery ? 'is-stale' : ''}`}
                                aria-label={t('forum.title')}
                                aria-busy={isInitialLoadingTopics && topics.length === 0}
                            >
                                {roomsHere.length > 0 && !(isInitialLoadingTopics && topics.length === 0) && (
                                    <ForumRooms
                                        rooms={roomsHere}
                                        hrefFor={hrefFor}
                                        onBeforeOpen={rowActions.beforeOpen}
                                        language={language}
                                        t={t}
                                    />
                                )}
                                {showSupport && <ForumSupportCard t={t} />}
                                {showWeeklyTeam && (
                                    <TeamOfTheWeek
                                        pick={weeklyTeam}
                                        hrefFor={hrefFor}
                                        onBeforeOpen={rowActions.beforeOpen}
                                        onImport={handleImportTeam}
                                        onPostOwn={() => openCreate({ team: featuredTeam, category: 'teams' })}
                                        t={t}
                                    />
                                )}
                                {isInitialLoadingTopics && topics.length === 0 ? (
                                    <>
                                        <ThreadCardSkeleton />
                                        <ThreadCardSkeleton />
                                        <ThreadCardSkeleton />
                                    </>
                                ) : isEmpty ? (
                                    <div className="forum-feed-empty">
                                        <PokeballIcon className="w-10 h-10 text-muted" />
                                        <h3 className="forum-feed-empty__title">{t('forum.emptyTitle')}</h3>
                                        <p className="forum-feed-empty__text">
                                            {searchQuery
                                                ? t('forum.emptySearch', { query: searchQuery })
                                                : t('forum.emptyCategory')}
                                        </p>
                                        <div className="forum-feed-empty__actions">
                                            {hasFilters && (
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => {
                                                        setSearchParams((prev) => {
                                                            const next = new URLSearchParams(prev);
                                                            next.delete('q');
                                                            next.delete('cat');
                                                            return next;
                                                        }, { replace: true });
                                                    }}
                                                >
                                                    {t('forum.clearFilters')}
                                                </button>
                                            )}
                                            {/* Inside a category, a new post starts in it (the Feedback room). */}
                                            <button type="button" onClick={() => openCreate(selectedCategory !== 'all' ? { category: selectedCategory } : null)} className="btn btn-primary btn-sm">
                                                {t('forum.createPost')}
                                            </button>
                                        </div>
                                    </div>
                                ) : dayGroups ? (
                                    dayGroups.map((group) => (
                                        <section key={group.id} className="forum-day" aria-labelledby={`forum-day-${group.id}`}>
                                            <h3 className="forum-section-title forum-day__title" id={`forum-day-${group.id}`}>
                                                {t(`forum.timeline.${group.id}`)}
                                                <span className="forum-day__count">{group.topics.length}</span>
                                            </h3>
                                            {group.topics.map((topic) => renderRow(topic, false))}
                                        </section>
                                    ))
                                ) : (
                                    feedRows.map((topic) => renderRow(topic, isRoomTopic(topic)))
                                )}
                            </section>
                        </div>
                    )}
                </main>

                <div className="forum-rail-scroll custom-scrollbar">{sidebar}</div>
            </div>

            <ForumDrawer open={isMenuOpen} onClose={closeMenu} {...explorerProps} />

            <TopicCreateModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSubmit={handleCreateTopicSubmit}
                isAdmin={isAdmin}
                savedTeams={savedTeams}
                currentTeam={currentTeam}
                teamName={teamName}
                initialTeam={createPreset?.team || null}
                initialCategory={createPreset?.category || null}
                mentionCandidates={forumTrainerNames}
                language={language}
                t={t}
            />

            {/* Hover details for a Pokémon in a shared team */}
            <AnchoredPopover
                isOpen={!!hoveredSlot}
                anchorRef={popoverAnchor}
                popoverRef={popoverRef}
                className="bg-surface border border-border rounded-lg shadow-xl p-3 text-xs w-48 space-y-1.5 elevation-3"
            >
                {hoveredSlot && (
                    <div>
                        <h4 className="font-bold text-fg capitalize mb-1">{hoveredSlot.pokemon.name}</h4>
                        {hoveredSlot.pokemon.customization?.ability && (
                            <p>
                                <span className="text-muted">{t('builder.ability')}:</span>{' '}
                                <span className="font-semibold text-fg capitalize">
                                    {hoveredSlot.pokemon.customization.ability.replace(/-/g, ' ')}
                                </span>
                            </p>
                        )}
                        {hoveredSlot.pokemon.customization?.item && (
                            <p>
                                <span className="text-muted">{t('builder.item')}:</span>{' '}
                                <span className="font-semibold text-fg capitalize">
                                    {hoveredSlot.pokemon.customization.item.replace(/-/g, ' ')}
                                </span>
                            </p>
                        )}
                        {hoveredSlot.pokemon.customization?.nature && (
                            <p>
                                <span className="text-muted">{t('builder.nature')}:</span>{' '}
                                <span className="font-semibold text-fg capitalize">
                                    {hoveredSlot.pokemon.customization.nature}
                                </span>
                            </p>
                        )}
                        {hoveredSlot.pokemon.customization?.moves?.length > 0 && (
                            <div className="mt-1 border-t border-border pt-1">
                                <span className="text-muted font-bold block mb-0.5">{t('builder.moves')}:</span>
                                <ul className="list-disc pl-3 space-y-0.5">
                                    {hoveredSlot.pokemon.customization.moves.filter(Boolean).map((m) => (
                                        <li key={m} className="capitalize text-fg">
                                            {m.replace(/-/g, ' ')}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </AnchoredPopover>

        </div>
    );
}
