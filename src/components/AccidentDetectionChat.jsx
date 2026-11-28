import { useState, useEffect, useRef, useMemo } from 'react';
import { useChatStore } from '../data/chatStore';
import { getAgentVisualIdentity, EXECUTABLE_AGENTS } from '../data/agentRegistry';
import AgentMessageBubble from './AgentMessageBubble';
import AgentThinkingIndicator from './AgentThinkingIndicator';
import GroupVideoCallStage from './GroupVideoCallStage';
import RightContextualPanel from './RightContextualPanel';
import ManageAgentPoolModal from './ManageAgentPoolModal';
import SquadGovernanceModal from './SquadGovernanceModal';
import ChatContextMenu from './ChatContextMenu';
import ConfirmModal from './ConfirmModal';
import CreateSquadModal from './CreateSquadModal';
import StartDirectChatModal from './StartDirectChatModal';
import MessageContextMenu from './MessageContextMenu';
import MessageInfoModal from './MessageInfoModal';
import ForwardMessageModal from './ForwardMessageModal';
import AskAiModal from './AskAiModal';
import DeleteMessageModal from './DeleteMessageModal';
import SquadMascot from './SquadMascot';
import { authStore, useAuthStore } from '../data/authStore';
import { apiService } from '../data/apiService';
import { syncManager } from '../data/syncManager';
import { formatLastSeen } from '../data/timeUtils';
import { filterVisibleChatMessages, isAgentStatusOnlyMessage, isAgentMessage } from '../data/messageUtils';

export default function AccidentDetectionChat({ onNavigateCalls, requestedChatId }) {
  const store = useChatStore();
  const auth = useAuthStore();
  const currentUser = auth.getCurrentUser() || authStore.getCurrentUser() || store.getActiveUser() || {
    id: 'user',
    name: 'Team Member',
    role: 'Software Engineer',
    avatar: 'TM'
  };
  const userPreferences = currentUser?.preferences || {};
  const wallpaper = userPreferences.wallpaper || 'doodle';
  const doodleOpacity = userPreferences.doodleOpacity ?? 0.08;
  const fontScale = userPreferences.fontScale ?? 14;
  const enterToSend = userPreferences.toggles?.enterToSend ?? true;
  const bubbleStyle = userPreferences.bubbleStyle || 'modern';
  const bubbleRadiusClass = bubbleStyle === 'sharp' ? 'rounded-md' : bubbleStyle === 'glass' ? 'rounded-xl backdrop-blur-md' : 'rounded-[20px]';
  const chatsMap = currentUser?.id ? store.getChats(currentUser.id) : (store.getChats('user') || {});

  const [selectedChat, setSelectedChat] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [isMessageSearchOpen, setIsMessageSearchOpen] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('info'); // 'info' | 'activity' | 'agents'

  // Chat Context Menu & Toast State
  const [contextMenuState, setContextMenuState] = useState(null); // { chat, position: { x, y } } | null
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState('success'); // 'success' | 'error'
  const [toastRetryAction, setToastRetryAction] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const toastTimerRef = useRef(null);

  const dismissToast = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setShowToast(false);
    setToastRetryAction(null);
  };

  const showToastFeedback = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastVariant('success');
    setToastRetryAction(null);
    setToastMessage(msg);
    setShowToast(true);
    toastTimerRef.current = setTimeout(() => {
      setShowToast(false);
      toastTimerRef.current = null;
    }, 2800);
  };

  const showErrorToastWithRetry = (msg, retryFn = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastVariant('error');
    setToastRetryAction(() => retryFn);
    setToastMessage(msg);
    setShowToast(true);
    toastTimerRef.current = setTimeout(() => {
      setShowToast(false);
      setToastRetryAction(null);
      toastTimerRef.current = null;
    }, 6500);
  };

  // Message input & state
  const [messageInput, setMessageInput] = useState('');
  const [mentionQuery, setMentionQuery] = useState(null);
  const [mentionSelectedIndex, setMentionSelectedIndex] = useState(0);

  const filteredMentionAgents = mentionQuery === null
    ? []
    : EXECUTABLE_AGENTS.filter((a) =>
      a.id.toLowerCase().includes(mentionQuery) ||
      a.name.toLowerCase().includes(mentionQuery) ||
      a.role.toLowerCase().includes(mentionQuery) ||
      (mentionQuery === 'ai' && a.id === 'tech-lead')
    );

  const handleMessageInputChange = (e) => {
    const val = e.target.value;
    setMessageInput(val);

    const cursorPos = e.target.selectionStart;
    const textBeforeCursor = val.slice(0, cursorPos);
    const match = textBeforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/);
    if (match) {
      setMentionQuery(match[1].toLowerCase());
      setMentionSelectedIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const handleSelectMentionAgent = (agent) => {
    const input = messageInputRef.current;
    const currentVal = messageInput;
    const cursorPos = input?.selectionStart || currentVal.length;
    const textBeforeCursor = currentVal.slice(0, cursorPos);
    const textAfterCursor = currentVal.slice(cursorPos);
    const replacedBefore = textBeforeCursor.replace(/(?:^|\s)@([a-zA-Z0-9_-]*)$/, (m) => {
      const leadingSpace = m.startsWith(' ') ? ' ' : '';
      return `${leadingSpace}@${agent.id} `;
    });
    const newText = replacedBefore + textAfterCursor;
    setMessageInput(newText);
    setMentionQuery(null);
    setTimeout(() => {
      input?.focus();
      const newPos = replacedBefore.length;
      input?.setSelectionRange(newPos, newPos);
    }, 20);
  };
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [activeAgentRuns, setActiveAgentRuns] = useState([]);
  const [agentRunsError, setAgentRunsError] = useState(null);
  const [feedbackByMessage, setFeedbackByMessage] = useState({});
  const [feedbackTableMissing, setFeedbackTableMissing] = useState(false);
  const [feedbackSubmittingIds, setFeedbackSubmittingIds] = useState(new Set());
  const [feedbackErrorByMessage, setFeedbackErrorByMessage] = useState({});

  // Message Context Menu, Modals & Actions State
  const [messageContextMenuState, setMessageContextMenuState] = useState(null); // { message, position: { x, y } } | null
  const [messageInfoModal, setMessageInfoModal] = useState(null); // message | null
  const [forwardModal, setForwardModal] = useState(null); // message | null
  const [askAiModal, setAskAiModal] = useState(null); // message | null
  const [deleteMessageModalState, setDeleteMessageModalState] = useState(null); // message | null
  const [replyingTo, setReplyingTo] = useState(null); // { id, sender, text } | null
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState(new Set());
  const messageInputRef = useRef(null);

  // Modals & Panels
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [arbitrateModal, setArbitrateModal] = useState(false);
  const [groupCallModal, setGroupCallModal] = useState(false);
  const [pendingCallType, setPendingCallType] = useState('video'); // 'voice' | 'video'
  const [selectedCallMembers, setSelectedCallMembers] = useState([]);
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberSearchResults, setMemberSearchResults] = useState([]);
  const [selectedProfileToAdd, setSelectedProfileToAdd] = useState(null);
  const [isSearchingUser, setIsSearchingUser] = useState(false);
  const [addMemberRole, setAddMemberRole] = useState('member');
  const [addMemberError, setAddMemberError] = useState('');
  const [showManagePoolModal, setShowManagePoolModal] = useState(false);
  const [showGovernanceModal, setShowGovernanceModal] = useState(false);
  const [showCreateSquadModal, setShowCreateSquadModal] = useState(false);
  const [showDirectChatModal, setShowDirectChatModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    isDanger: false,
    onConfirm: null
  });

  // Resizable left sidebar state
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(300);
  const [isDraggingLeft, setIsDraggingLeft] = useState(false);

  // Drag event listeners for resizing left sidebar
  useEffect(() => {
    if (!isDraggingLeft) return;

    const handleMouseMove = (e) => {
      const newWidth = Math.min(Math.max(e.clientX - 12, 220), 520);
      setLeftSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsDraggingLeft(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingLeft]);

  // Active in-chat call state
  const [activeCall, setActiveCall] = useState(null);
  const [isCallMinimized, setIsCallMinimized] = useState(false);

  // Scrolling references & state
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);
  const prevMessagesLength = useRef(0);

  const availableChatIds = Object.keys(chatsMap);
  const currentChat = chatsMap[selectedChat] || (availableChatIds.length > 0 ? chatsMap[availableChatIds[0]] : null);
  const rawMessages = currentChat?.messages || [];
  const messages = useMemo(() => {
    return filterVisibleChatMessages(rawMessages);
  }, [rawMessages]);
  const pinnedMessage = messages.find((m) => m && m.isPinned);

  // Auto-select valid chat if selectedChat is not found in user's visible chats
  useEffect(() => {
    if (requestedChatId && chatsMap[requestedChatId]) {
      setSelectedChat(requestedChatId);
      return;
    }
    if (availableChatIds.length > 0 && (!selectedChat || !chatsMap[selectedChat])) {
      setSelectedChat(availableChatIds[0]);
    }
  }, [chatsMap, selectedChat, requestedChatId]);

  // Load conversation messages from Supabase backend & subscribe to Realtime updates
  useEffect(() => {
    const activeUid = currentUser?.id || currentUser?.dbId;
    if (!selectedChat || !activeUid) {
      syncManager.setActiveChat(null);
      return;
    }

    syncManager.setActiveChat(selectedChat);
    store.markChatAsRead(selectedChat);

    let isMounted = true;
    setIsLoadingMessages(true);
    setChatError(null);

    // 1. Fetch conversation history from Supabase
    apiService.messages.getMessages(selectedChat, activeUid)
      .then(({ data, error }) => {
        if (!isMounted) return;
        setIsLoadingMessages(false);
        if (error) {
          console.warn('Could not fetch messages from Supabase:', error);
          if (!currentChat?.messages || currentChat.messages.length === 0) {
            setChatError('Could not load latest messages from server.');
          }
        } else if (data) {
          store.setSquadMessages(selectedChat, data);
          // Mark incoming unread messages as read & delivered for this active user
          store.markChatAsRead(selectedChat);
          store.markMessagesRead(selectedChat, activeUid, currentUser?.name || 'Member');
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setIsLoadingMessages(false);
        console.error('Error fetching messages:', err);
      });

    // 2. Scoped Realtime Postgres subscription for active squad messages (filtered by squad_id=eq.<id>)
    const unsubscribe = apiService.messages.subscribeToSquadMessages(
      selectedChat,
      {
        onInsert: (newMsg) => {
          if (!store.isMember(selectedChat, activeUid)) return;
          store.addMessage(selectedChat, newMsg);
          if (newMsg.senderId !== activeUid) {
            store.markChatAsRead(selectedChat);
            store.markMessagesRead(selectedChat, activeUid, currentUser?.name || 'Member');
          }
        },
        onUpdate: (updated) => {
          if (!store.isMember(selectedChat, activeUid)) return;
          if (updated && updated.id) {
            store.updateMessage(selectedChat, updated.id, {
              text: updated.text,
              reactions: updated.reactions || {},
              replyTo: updated.replyTo || null,
              isPinned: updated.isPinned,
              isStarred: updated.isStarred,
              readBy: updated.readBy || updated.read_by || [],
              read_by: updated.read_by || updated.readBy || [],
              deliveredTo: updated.deliveredTo || updated.delivered_to || [],
              delivered_to: updated.delivered_to || updated.deliveredTo || []
            });
          }
        },
        onDelete: (deletedId) => {
          if (!store.isMember(selectedChat, activeUid)) return;
          if (deletedId) {
            store.deleteMessage(selectedChat, deletedId);
          }
        }
      },
      activeUid
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [selectedChat, currentUser?.id]);

  // Check system health on mount and periodically every 15 seconds
  useEffect(() => {
    store.checkSystemHealth?.();
    const intervalId = setInterval(() => {
      store.checkSystemHealth?.();
    }, 15000);
    return () => clearInterval(intervalId);
  }, []);

  // Squad-scoped Realtime subscription for active agent_runs ("<agent> is thinking...")
  useEffect(() => {
    const activeUid = currentUser?.id || currentUser?.dbId;
    if (!selectedChat || !activeUid) {
      setActiveAgentRuns([]);
      setAgentRunsError(null);
      return;
    }

    let isMounted = true;
    setActiveAgentRuns([]);
    setAgentRunsError(null);

    apiService.agents
      ?.getActiveRuns?.(selectedChat)
      ?.then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          setAgentRunsError(error);
          return;
        }
        setActiveAgentRuns(Array.isArray(data) ? data : []);
      })
      ?.catch((err) => {
        if (!isMounted) return;
        setAgentRunsError(err?.message || 'Unable to check agent status');
      });

    const unsubscribeRuns = apiService.agents?.subscribeToAgentRuns?.(selectedChat, {
      onRunChange: (payload) => {
        if (!isMounted || !store.isMember(selectedChat, activeUid)) return;
        const eventType = payload?.eventType;
        const row = payload?.new || {};
        const oldRow = payload?.old || {};
        const runId = row.id || oldRow.id;
        if (!runId) return;

        setActiveAgentRuns((prev) => {
          const filtered = prev.filter((r) => r.id !== runId);
          if (eventType === 'DELETE') return filtered;
          if (row.status === 'queued' || row.status === 'thinking') {
            return [...filtered, row];
          }
          return filtered;
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribeRuns?.();
      setActiveAgentRuns([]);
    };
  }, [selectedChat, currentUser?.id, currentUser?.dbId]);

  // Load current user's agent_feedback for active squad
  useEffect(() => {
    const activeUid = currentUser?.id || currentUser?.dbId;
    if (!selectedChat || !activeUid) {
      setFeedbackByMessage({});
      setFeedbackTableMissing(false);
      setFeedbackErrorByMessage({});
      return;
    }

    let isMounted = true;
    setFeedbackByMessage({});
    setFeedbackTableMissing(false);
    setFeedbackErrorByMessage({});

    apiService.agents
      ?.getSquadFeedback?.(selectedChat)
      ?.then(({ data, tableMissing }) => {
        if (!isMounted) return;
        if (tableMissing) {
          setFeedbackTableMissing(true);
          return;
        }
        const mapped = {};
        for (const row of data || []) {
          if (row?.message_id && row?.rating) {
            mapped[row.message_id] = row.rating;
          }
        }
        setFeedbackByMessage(mapped);
      })
      ?.catch(() => { });

    return () => {
      isMounted = false;
    };
  }, [selectedChat, currentUser?.id, currentUser?.dbId]);

  const handleAgentFeedback = async (msg, agentId, rating) => {
    if (!selectedChat || !msg?.id) return;
    setFeedbackSubmittingIds((prev) => new Set(prev).add(msg.id));
    setFeedbackErrorByMessage((prev) => {
      const next = { ...prev };
      delete next[msg.id];
      return next;
    });

    const { error, tableMissing } = await apiService.agents.submitFeedback({
      messageId: msg.id,
      squadId: selectedChat,
      agentId,
      rating
    });

    setFeedbackSubmittingIds((prev) => {
      const next = new Set(prev);
      next.delete(msg.id);
      return next;
    });

    if (tableMissing) {
      setFeedbackTableMissing(true);
      showErrorToastWithRetry('Feedback table (agent_feedback) is not deployed yet.');
      return;
    }
    if (error) {
      setFeedbackErrorByMessage((prev) => ({ ...prev, [msg.id]: error }));
      showErrorToastWithRetry(`Could not save feedback: ${error}`);
      return;
    }
    setFeedbackByMessage((prev) => ({ ...prev, [msg.id]: rating }));
  };

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Cursor pagination: loading older historical messages
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  const handleLoadOlderMessages = async () => {
    if (isLoadingOlder || !selectedChat) return;
    const container = messagesContainerRef.current;
    const oldScrollHeight = container ? container.scrollHeight : 0;
    const oldScrollTop = container ? container.scrollTop : 0;

    setIsLoadingOlder(true);
    const result = await store.loadOlderMessages?.(selectedChat, 30);
    setIsLoadingOlder(false);

    if (result && result.loaded > 0 && container) {
      // Maintain scroll offset so viewport does not jump
      requestAnimationFrame(() => {
        const newScrollHeight = container.scrollHeight;
        container.scrollTop = oldScrollTop + (newScrollHeight - oldScrollHeight);
      });
    }
  };

  // Scroll checking
  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    // Trigger reverse infinite scroll when scrolled near top
    if (container.scrollTop < 60 && !isLoadingOlder && store.hasMoreHistory?.(selectedChat)) {
      handleLoadOlderMessages();
    }

    const threshold = 100; // pixels from bottom considered "at bottom"
    const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight <= threshold;
    setIsAtBottom(atBottom);
    if (atBottom) {
      setHasUnreadBelow(false);
    }
  };

  const scrollToBottom = (behavior = 'smooth') => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
    setIsAtBottom(true);
    setHasUnreadBelow(false);
  };

  // Scroll to bottom when switching chats and reset any pending call selection state
  useEffect(() => {
    scrollToBottom('auto');
    prevMessagesLength.current = messages.length;
    setSelectedCallMembers([]);
    setGroupCallModal(false);
  }, [selectedChat]);

  // Keep chat positioned at bottom when new messages arrive if near bottom, or show indicator if scrolled up
  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      const latestMsg = messages[messages.length - 1];
      if (latestMsg?.isSelf) {
        scrollToBottom('smooth');
      } else {
        if (isAtBottom) {
          scrollToBottom('smooth');
        } else {
          setHasUnreadBelow(true);
        }
      }
    }
    prevMessagesLength.current = messages.length;
  }, [messages, isAtBottom]);

  const isGroup = currentChat?.type === 'group';
  const activeUserRole = isGroup && store.getUserRole && currentChat?.id ? store.getUserRole(currentChat.id, currentUser?.id) : null;
  const isOwner = isGroup && activeUserRole === 'owner';
  const isAdmin = isGroup && activeUserRole === 'admin';
  const isAdminOrOwner = isGroup && (isOwner || isAdmin);

  // Handle message sending
  const handleSendMessage = async (e, overrideText = null, overrideReplyTo = null) => {
    e?.preventDefault?.();
    const userText = (overrideText !== null ? overrideText : (messageInput || messageInputRef.current?.value || '')).trim();
    if (!userText || isSending) return;
    setMentionQuery(null);

    // Check broadcast governance policy: if adminOnlyMessaging is enabled, only admins/owner can send
    if (currentChat?.type === 'group' && currentChat?.governance?.adminOnlyMessaging && !isAdminOrOwner) {
      showToastFeedback('Only Admins or the Squad Owner can send messages in this squad.');
      return;
    }

    const activeReplyTo = overrideReplyTo ? {
      id: overrideReplyTo.id,
      sender: overrideReplyTo.sender,
      text: overrideReplyTo.text
    } : replyingTo ? {
      id: replyingTo.id,
      sender: replyingTo.sender,
      text: replyingTo.text
    } : null;

    if (overrideText === null) {
      setMessageInput('');
      if (messageInputRef.current) messageInputRef.current.value = '';
      setReplyingTo(null);
    }
    setIsSending(true);

    const clientMsgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const roleTitle = currentChat?.type === 'direct'
      ? currentUser.role
      : (currentUser.role || (isOwner ? 'Squad Owner' : isAdmin ? 'Squad Admin' : 'Member'));

    const optimisticMsg = {
      id: clientMsgId,
      clientMsgId,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'message',
      sender: currentUser.name,
      senderId: currentUser.id || currentUser.dbId || 'user',
      role: roleTitle,
      text: userText,
      replyTo: activeReplyTo,
      readBy: [],
      deliveredTo: [],
      createdAt: new Date().toISOString(),
      isSelf: true,
      status: 'sending'
    };

    // 1. Optimistic local update
    store.addMessage(selectedChat, optimisticMsg);
    setTimeout(() => scrollToBottom('smooth'), 40);

    const messagePayload = {
      id: clientMsgId,
      squadId: selectedChat,
      senderId: currentUser.id || currentUser.dbId || 'user',
      senderName: currentUser.name,
      roleTitle,
      text: userText,
      type: 'message',
      replyTo: activeReplyTo
    };

    // 2. Persist to Supabase backend or queue if offline
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      store.markMessageFailed(selectedChat, clientMsgId, {
        error: 'Network unavailable. Queued to send when online.',
        errorType: 'network',
        status: 0,
        isRetryable: true
      });
      syncManager.queueAction('SEND_MESSAGE', messagePayload);
      showToastFeedback('Offline · Message queued for delivery');
      setIsSending(false);
      return;
    }

    const res = await apiService.messages.sendMessage(messagePayload);
    setIsSending(false);

    if (res?.data && !res?.error) {
      store.reconcileMessage(selectedChat, clientMsgId, res.data);
      if (Array.isArray(res.agentReplies)) {
        for (const rep of res.agentReplies) {
          store.addMessage(selectedChat, rep);
        }
        if (res.agentReplies.length > 0) {
          setTimeout(() => scrollToBottom('smooth'), 50);
        }
      }
      store.recordRoutingResult?.(selectedChat, {
        classification: res.classification,
        selectedAgentIds: res.selectedAgentIds || res.selected_agent_ids || [],
        routingStatus: res.routingStatus || res.routing_status,
        processingStatus: res.processingStatus || res.processing_status,
        silenced: res.silenced,
        retryable: res.retryable,
        errorCode: res.errorCode || res.error_code,
        errorClass: res.errorClass || res.error_class,
        triggerMessageId: clientMsgId
      });
    } else {
      const err = res || {};
      const errorMsg = err.error || 'Failed to send message';
      const errorType = err.errorType || 'server_error';

      store.recordRoutingResult?.(selectedChat, {
        classification: res?.classification,
        selectedAgentIds: res?.selectedAgentIds || res?.selected_agent_ids || [],
        routingStatus: res?.routingStatus || res?.routing_status || 'error',
        processingStatus: res?.processingStatus || res?.processing_status || 'failed',
        silenced: res?.silenced,
        retryable: res?.retryable,
        errorCode: res?.errorCode || res?.error_code || errorMsg,
        errorClass: res?.errorClass || res?.error_class || errorType,
        triggerMessageId: clientMsgId
      });

      if (errorType === 'network') {
        syncManager.queueAction('SEND_MESSAGE', messagePayload);
        store.markMessageFailed(selectedChat, clientMsgId, {
          error: errorMsg,
          errorType: 'network',
          status: err.status || 0,
          isRetryable: true
        });
        showToastFeedback('Network unavailable · Message queued to retry');
      } else if (errorType === 'timeout') {
        store.markMessageFailed(selectedChat, clientMsgId, {
          error: errorMsg,
          errorType: 'timeout',
          status: 408,
          isRetryable: true
        });
        showToastFeedback('Request timed out · Tap Retry to try again');
      } else if (errorType === 'server_error') {
        // HTTP 500 error: Do NOT queue for background loop! Visible failed state with manual retry!
        store.markMessageFailed(selectedChat, clientMsgId, {
          error: errorMsg,
          errorType: 'server_error',
          status: err.status || 500,
          isRetryable: true
        });
        showToastFeedback(`Backend error (${err.status || 500}) · Tap Retry to try again`);
      } else {
        // Permanent client error: 400, 401, 403, 404
        store.markMessageFailed(selectedChat, clientMsgId, {
          error: errorMsg,
          errorType,
          status: err.status || 400,
          isRetryable: false
        });
        showToastFeedback(errorMsg);
      }
    }
  };

  // Handle manual retry of a failed message
  const handleRetryMessage = async (msg) => {
    if (!msg || !selectedChat) return;
    const clientMsgId = msg.clientMsgId || msg.id;

    store.markMessageSending(selectedChat, clientMsgId);

    const messagePayload = {
      id: clientMsgId,
      squadId: selectedChat,
      senderId: currentUser.id || currentUser.dbId || 'user',
      senderName: currentUser.name,
      roleTitle: msg.role || 'Member',
      text: msg.text,
      type: msg.type || 'message',
      replyTo: msg.replyTo || null
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      store.markMessageFailed(selectedChat, clientMsgId, {
        error: 'Network unavailable. Tap retry when connected.',
        errorType: 'network',
        status: 0,
        isRetryable: true
      });
      showToastFeedback('Still offline · Tap retry when connected');
      return;
    }

    const res = await apiService.messages.sendMessage(messagePayload);
    if (res?.data && !res?.error) {
      store.reconcileMessage(selectedChat, clientMsgId, res.data);
      showToastFeedback('Message sent successfully');
      if (Array.isArray(res.agentReplies)) {
        for (const rep of res.agentReplies) {
          store.addMessage(selectedChat, rep);
        }
        if (res.agentReplies.length > 0) {
          setTimeout(() => scrollToBottom('smooth'), 50);
        }
      }
      store.recordRoutingResult?.(selectedChat, {
        classification: res.classification,
        selectedAgentIds: res.selectedAgentIds || res.selected_agent_ids || [],
        routingStatus: res.routingStatus || res.routing_status,
        processingStatus: res.processingStatus || res.processing_status,
        silenced: res.silenced,
        retryable: res.retryable,
        errorCode: res.errorCode || res.error_code,
        errorClass: res.errorClass || res.error_class,
        triggerMessageId: clientMsgId
      });
    } else {
      const err = res || {};
      const errorMsg = err.error || 'Retry failed';
      const errorType = err.errorType || 'server_error';
      store.recordRoutingResult?.(selectedChat, {
        classification: res?.classification,
        selectedAgentIds: res?.selectedAgentIds || res?.selected_agent_ids || [],
        routingStatus: res?.routingStatus || res?.routing_status || 'error',
        processingStatus: res?.processingStatus || res?.processing_status || 'failed',
        silenced: res?.silenced,
        retryable: res?.retryable,
        errorCode: res?.errorCode || res?.error_code || errorMsg,
        errorClass: res?.errorClass || res?.error_class || errorType,
        triggerMessageId: clientMsgId
      });
      store.markMessageFailed(selectedChat, clientMsgId, {
        error: errorMsg,
        errorType,
        status: err.status || 500,
        isRetryable: Boolean(err.isRetryable)
      });
      showToastFeedback(`Retry failed: ${errorMsg}`);
    }
  };

  // Message Context Menu Action Router
  const handleMessageAction = async (action, msg) => {
    switch (action) {
      case 'info':
        setMessageInfoModal(msg);
        break;

      case 'reply':
        setReplyingTo({
          id: msg.id,
          sender: msg.sender,
          text: msg.text
        });
        setTimeout(() => messageInputRef.current?.focus(), 60);
        break;

      case 'copy':
        if (msg.text) {
          navigator.clipboard.writeText(msg.text);
          showToastFeedback('Message copied to clipboard');
        }
        break;

      case 'forward':
        setForwardModal(msg);
        break;

      case 'pin': {
        const chatId = selectedChat || currentChat?.id;
        if (!chatId) break;
        const isPinnedNow = store.togglePinMessage(chatId, msg.id);
        showToastFeedback(isPinnedNow ? 'Message pinned to chat' : 'Message unpinned');
        break;
      }

      case 'ask-ai':
        setAskAiModal(msg);
        break;

      case 'star': {
        const chatId = selectedChat || currentChat?.id;
        if (!chatId) break;
        const isStarredNow = store.toggleStarMessage(chatId, msg.id);
        showToastFeedback(isStarredNow ? 'Message starred' : 'Message unstarred');
        break;
      }

      case 'select':
        setSelectionMode(true);
        setSelectedMessageIds(new Set([msg.id]));
        break;

      case 'delete':
        setDeleteMessageModalState(msg);
        break;

      default:
        break;
    }
  };

  // Delete Message Handlers:
  // 1. Delete for Me: Message disappears ONLY for current user
  const handleDeleteForMe = async (msg, targetChatId = selectedChat) => {
    const chatId = targetChatId || selectedChat || currentChat?.id;
    const uid = currentUser?.id || currentUser?.dbId || 'user';
    if (!msg || !chatId || !uid) return;
    store.deleteMessage(chatId, msg.id);
    const res = await apiService.messages.deleteMessageForUser(msg.id, uid);
    if (res?.error) {
      showErrorToastWithRetry(res.error || 'Could not delete message for you.', () => handleDeleteForMe(msg, chatId));
      return;
    }
    showToastFeedback('Message deleted for you');
  };

  const handleBulkDeleteForMe = async (idsArray, targetChatId = selectedChat) => {
    const uid = currentUser?.id || currentUser?.dbId;
    if (!targetChatId || !uid || !idsArray?.length) return;
    const res = await apiService.messages.deleteMultipleMessagesForUser(idsArray, uid);
    if (res?.error) {
      showErrorToastWithRetry(
        res.error || `Could not delete ${idsArray.length} messages.`,
        () => handleBulkDeleteForMe(idsArray, targetChatId)
      );
      return;
    }
    store.deleteMultipleMessages(targetChatId, idsArray);
    showToastFeedback(`Deleted ${idsArray.length} messages for you`);
    setSelectionMode(false);
    setSelectedMessageIds(new Set());
  };

  // 2. Delete for Everyone: Message removed globally from Supabase
  const handleDeleteForEveryone = async (msg, targetChatId = selectedChat) => {
    const chatId = targetChatId || selectedChat || currentChat?.id;
    const uid = currentUser?.id || currentUser?.dbId || 'user';
    if (!msg || !chatId) return;
    store.deleteMessage(chatId, msg.id);
    const res = await apiService.messages.deleteMessage(msg.id, uid);
    if (res?.error) {
      showErrorToastWithRetry(
        res.error?.message || res.error || 'Could not delete message for everyone.',
        () => handleDeleteForEveryone(msg, chatId)
      );
      return;
    }
    showToastFeedback('Message deleted for everyone');
  };

  // Handle MCP Sensitive Action Approval / Rejection (Human-in-the-loop security)
  const handleApproveAction = async (msg) => {
    if (!msg.pendingAction) return;
    try {
      showToastFeedback(`Executing ${msg.pendingAction.tool_name}...`);
      const res = await apiService.integrations.confirmAction({
        user_id: currentUser?.id || currentUser?.dbId || 'user',
        log_id: msg.pendingAction.log_id,
        approved: true,
        provider: msg.pendingAction.provider,
        tool_name: msg.pendingAction.tool_name,
        arguments: msg.pendingAction.arguments,
        squad_id: selectedChat
      });

      if (res.data?.status === 'success') {
        showToastFeedback('Action approved and executed successfully!');
        const executionOutput = res.data.result?.content?.[0]?.text || 'Action executed successfully.';
        const updatedMsg = {
          ...msg,
          pendingAction: { ...msg.pendingAction, status: 'executed' },
          text: msg.text + `\n\n✅ **Approved & Executed via ${msg.pendingAction.provider?.toUpperCase()}:**\n${executionOutput}`
        };
        store.updateMessage(selectedChat, msg.id, updatedMsg);
      } else {
        showToastFeedback(`Action failed: ${res.error || 'Server error'}`);
      }
    } catch (err) {
      showToastFeedback(`Action failed: ${err.message}`);
    }
  };

  const handleRejectAction = async (msg) => {
    if (!msg.pendingAction) return;
    try {
      await apiService.integrations.confirmAction({
        user_id: currentUser?.id || currentUser?.dbId || 'user',
        log_id: msg.pendingAction.log_id,
        approved: false,
        provider: msg.pendingAction.provider,
        tool_name: msg.pendingAction.tool_name,
        arguments: msg.pendingAction.arguments,
        squad_id: selectedChat
      });
      showToastFeedback('Action was rejected.');
      const updatedMsg = {
        ...msg,
        pendingAction: { ...msg.pendingAction, status: 'rejected' },
        text: msg.text + `\n\n❌ **Action Cancelled by User**`
      };
      store.updateMessage(selectedChat, msg.id, updatedMsg);
    } catch (err) {
      showToastFeedback(`Error: ${err.message}`);
    }
  };

  // Multi-message selection toggle
  const toggleMessageSelection = (msgId) => {
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) {
        next.delete(msgId);
      } else {
        next.add(msgId);
      }
      return next;
    });
  };

  // Forward message to selected chats
  const handleForwardMessage = async (targetChatIds, msgToForward) => {
    for (const targetId of targetChatIds) {
      const fwdMsgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const fwdPayload = {
        id: fwdMsgId,
        squadId: targetId,
        senderId: currentUser.id || currentUser.dbId || 'user',
        senderName: currentUser.name,
        roleTitle: currentUser.role || 'Member',
        text: msgToForward.text,
        type: 'message',
        forwarded: true
      };
      store.addMessage(targetId, {
        ...fwdPayload,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSelf: true
      });
      await apiService.messages.sendMessage(fwdPayload);
    }
    showToastFeedback(`Forwarded message to ${targetChatIds.length} ${targetChatIds.length === 1 ? 'chat' : 'chats'}`);
  };

  // Calling is not connected yet (WebRTC signaling pending)
  const startDirectCall = () => {
    showToastFeedback('Voice & video calling are not connected yet (WebRTC service pending).');
  };

  const startGroupCall = () => {
    setGroupCallModal(false);
    setSelectedCallMembers([]);
    showToastFeedback('Group voice & video calling are not connected yet (WebRTC service pending).');
  };

  const handleInitiateCall = (type = 'voice') => {
    if (!currentChat) return;
    showToastFeedback(
      `${type === 'video' ? 'Video' : 'Voice'} calling is not connected yet (WebRTC service pending).`
    );
  };

  const handleEndCall = () => {
    if (!activeCall) return;
    const durMins = Math.floor(activeCall.seconds / 60);
    const durSecs = activeCall.seconds % 60;
    const formattedDuration = durMins > 0 ? `${durMins} min ${durSecs}s` : `${durSecs}s`;

    store.recordCallEvent(selectedChat, {
      callType: activeCall.type,
      direction: 'outgoing',
      title: activeCall.title,
      duration: formattedDuration,
      participants: activeCall.participants,
      status: 'ended'
    });

    // Reset active call and clear any participant selection state
    setActiveCall(null);
    setIsCallMinimized(false);
    setSelectedCallMembers([]);
  };

  const handleEndVideoCall = (duration, participants) => {
    store.recordCallEvent(selectedChat, {
      callType: 'video',
      direction: 'outgoing',
      title: activeCall?.title || `${currentChat.title} · Video Call`,
      duration: duration || '1 min',
      participants: participants || activeCall?.participants || [currentUser.name],
      status: 'ended'
    });

    // Reset active call and clear any participant selection state
    setActiveCall(null);
    setIsCallMinimized(false);
    setSelectedCallMembers([]);
  };

  // Member search by unique username
  const handleMemberSearchChange = async (val) => {
    setMemberSearchQuery(val);
    setSelectedProfileToAdd(null);
    setAddMemberError('');
    const clean = val.trim().toLowerCase().replace(/^@/, '');
    if (clean.length >= 1) {
      const { data } = await apiService.auth.searchProfiles(clean);
      setMemberSearchResults(data || []);
    } else {
      setMemberSearchResults([]);
    }
  };

  // Member management by unique username (Squad groups only)
  const handleAddMemberSubmit = async (e) => {
    e?.preventDefault();
    if (!currentChat || currentChat.type !== 'group') return;

    const targetUsername = (selectedProfileToAdd?.username || memberSearchQuery).trim();
    if (!targetUsername) {
      setAddMemberError('Please enter a valid @username.');
      return;
    }

    setAddMemberError('');
    setIsSearchingUser(true);

    const res = await store.addMemberByUsername(selectedChat, targetUsername, addMemberRole);
    setIsSearchingUser(false);

    if (res.success) {
      showToastFeedback(`Added @${res.member.username || targetUsername} to ${currentChat.title}!`);
      setMemberSearchQuery('');
      setSelectedProfileToAdd(null);
      setMemberSearchResults([]);
      setAddMemberModal(false);
    } else {
      setAddMemberError(res.error || `User "@${targetUsername}" not found. Verify their username.`);
    }
  };

  // Context menu triggers and handlers
  const handleOpenChatMenu = (chat, e) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setContextMenuState({
      chat,
      position: { x: rect.right - 10, y: rect.bottom + 4 }
    });
  };

  const handleOpenChatContextMenu = (chat, e) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenuState({
      chat,
      position: { x: e.clientX, y: e.clientY }
    });
  };

  const handleChatMenuAction = (action, payload) => {
    const targetChat = payload?.chat || payload;
    if (!targetChat) return;

    switch (action) {
      case 'archive': {
        const isArchived = store.toggleArchiveChat(targetChat.id);
        showToastFeedback(isArchived ? `Archived "${targetChat.title}"` : `Unarchived "${targetChat.title}"`);
        break;
      }
      case 'mute': {
        const duration = payload.duration || '8 hours';
        store.muteChat(targetChat.id, duration);
        showToastFeedback(`Muted notifications (${duration}) for "${targetChat.title}"`);
        break;
      }
      case 'unmute': {
        store.muteChat(targetChat.id, false);
        showToastFeedback(`Unmuted notifications for "${targetChat.title}"`);
        break;
      }
      case 'pin': {
        const isPinned = store.togglePinChat(targetChat.id);
        showToastFeedback(isPinned ? `Pinned "${targetChat.title}" to top` : `Unpinned "${targetChat.title}"`);
        break;
      }
      case 'unread': {
        const isUnread = store.toggleUnreadChat(targetChat.id);
        showToastFeedback(isUnread ? `Marked "${targetChat.title}" as unread` : `Marked "${targetChat.title}" as read`);
        break;
      }
      case 'favourite': {
        const isFav = store.toggleFavouriteChat(targetChat.id);
        showToastFeedback(isFav ? `Added "${targetChat.title}" to favourites` : `Removed "${targetChat.title}" from favourites`);
        break;
      }
      case 'close': {
        showToastFeedback(`Closed chat "${targetChat.title}"`);
        break;
      }
      case 'listTag': {
        const tag = payload.tag;
        store.toggleChatListTag(targetChat.id, tag);
        showToastFeedback(`Updated label "${tag}" on "${targetChat.title}"`);
        break;
      }
      case 'clear': {
        setConfirmDialog({
          isOpen: true,
          title: 'Clear Conversation',
          message: `Are you sure you want to clear all messages in "${targetChat.title}"?`,
          confirmLabel: 'Clear Messages',
          isDanger: true,
          onConfirm: () => {
            if (targetChat?.id) {
              store.clearChat(targetChat.id, currentUser?.id);
            }
            showToastFeedback(`Cleared conversation history`);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        });
        break;
      }
      case 'block': {
        const isBlocked = store.toggleBlockChat(targetChat.id);
        showToastFeedback(isBlocked ? `Blocked "${targetChat.title}"` : `Unblocked "${targetChat.title}"`);
        break;
      }
      case 'delete': {
        setConfirmDialog({
          isOpen: true,
          title: 'Delete Chat',
          message: `Are you sure you want to permanently delete chat with "${targetChat.title}"?`,
          confirmLabel: 'Delete Chat',
          isDanger: true,
          onConfirm: () => {
            store.deleteChat(targetChat.id);
            showToastFeedback(`Deleted "${targetChat.title}"`);
            const remaining = Object.keys(chatsMap).filter((id) => id !== targetChat.id);
            if (remaining.length > 0) {
              setSelectedChat(remaining[0]);
            }
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        });
        break;
      }
      case 'exitGroup': {
        setConfirmDialog({
          isOpen: true,
          title: 'Exit Squad',
          message: `Are you sure you want to exit squad "${targetChat.title}"?`,
          confirmLabel: 'Exit Squad',
          isDanger: true,
          onConfirm: () => {
            store.exitGroup(targetChat.id);
            showToastFeedback(`Left squad "${targetChat.title}"`);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          }
        });
        break;
      }
      default:
        break;
    }
  };

  const chatsList = Object.values(chatsMap);
  const archivedChats = chatsList.filter((c) => c && c.isArchived);
  const archivedCount = archivedChats.length;
  const unreadCount = chatsList.filter((c) => c && !c.isArchived && (c.isUnread || (c.unreadCount > 0) || c.isWarning)).length;
  const projectsCount = chatsList.filter((c) => c && !c.isArchived && (c.type === 'group' || c.type === 'project' || (c.tags && c.tags.includes('Project')))).length;

  // Helper to extract the most recent activity timestamp for reliable activity-based sorting
  const getChatTimestamp = (c) => {
    if (!c) return 0;
    if (c.lastActivity) {
      const t = new Date(c.lastActivity).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    if (Array.isArray(c.messages) && c.messages.length > 0) {
      const last = c.messages[c.messages.length - 1];
      if (last?.createdAt) {
        const t = new Date(last.createdAt).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
      if (last?.time) {
        const t = new Date(last.time).getTime();
        if (!isNaN(t) && t > 0) return t;
      }
    }
    if (c.updatedAt || c.updated_at) {
      const t = new Date(c.updatedAt || c.updated_at).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    if (c.createdAt || c.created_at) {
      const t = new Date(c.createdAt || c.created_at).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    return 0;
  };

  const filteredChats = chatsList
    .filter((c) => {
      if (!c || !c.id) return false;
      if (chatSearchQuery.trim()) {
        const q = chatSearchQuery.trim().toLowerCase();
        const matchTitle = c.title?.toLowerCase().includes(q);
        const matchDesc = c.description?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }
      if (activeTab === 'archived') return Boolean(c.isArchived);
      if (c.isArchived && activeTab !== 'archived') return false;
      if (activeTab === 'unread') return c.isUnread || (c.unreadCount > 0) || c.isWarning;
      if (activeTab === 'favourites') return c.isFavourite;
      if (activeTab === 'groups' || activeTab === 'projects') return c.type === 'group' || c.type === 'project' || (c.tags && c.tags.includes('Project'));
      if (activeTab === 'direct') return c.type === 'direct';
      return true;
    })
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      const timeA = getChatTimestamp(a);
      const timeB = getChatTimestamp(b);
      return timeB - timeA;
    });

  return (
    <div className="flex h-full w-full bg-transparent overflow-hidden p-2 sm:p-3 gap-3">
      {/* 1. CHATS SIDEBAR (RESIZABLE) */}
      <aside
        style={{ width: `${leftSidebarWidth}px` }}
        className="relative max-w-[calc(100vw-88px)] flex-shrink-0 bg-[var(--lp-sunken)] border border-[var(--lp-line)] rounded-3xl h-full flex flex-col z-30 select-none overflow-hidden"
      >
        {/* Resize Handle (Right Border) */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsDraggingLeft(true);
          }}
          className="absolute top-0 -right-1 w-2.5 h-full cursor-col-resize hover:bg-primary/20 active:bg-primary/40 transition-colors z-40 group flex items-center justify-center"
          title="Drag to resize chat list"
        >
          <div className={`w-0.5 h-10 rounded-full transition-colors ${isDraggingLeft ? 'bg-primary' : 'bg-outline/20 group-hover:bg-primary/80'}`} />
        </div>
        {/* Chats Header & Search */}
        <div className="p-4 flex flex-col gap-3 border-b border-white/[0.07]">
          <div className="flex items-center justify-between">
            <span className="font-headline-sm text-base text-on-surface font-bold tracking-tight">Messages</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowDirectChatModal(true)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-primary hover:text-on-surface"
                title="Start Personal Chat (Direct Message)"
              >
                <span className="material-symbols-outlined text-[18px]">chat</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateSquadModal(true)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                title="Create New Squad (Group)"
              >
                <span className="material-symbols-outlined text-[18px]">group_add</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDirectChatModal(true)}
            className="w-full py-2 px-4 rounded-full bg-primary hover:bg-white text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors duration-150 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>New chat</span>
          </button>

          {/* Search Bar */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/25 border border-white/[0.08] focus-within:border-primary/40 transition-colors duration-150">
            <span className="material-symbols-outlined text-outline text-[17px]">search</span>
            <input
              value={chatSearchQuery}
              onChange={(e) => setChatSearchQuery(e.target.value)}
              className="w-full bg-transparent border-0 font-body-sm text-xs text-on-surface placeholder:text-outline focus:outline-none"
              placeholder="Search conversations"
              type="text"
            />
            {chatSearchQuery && (
              <button
                type="button"
                onClick={() => setChatSearchQuery('')}
                aria-label="Clear conversation search"
                className="text-on-surface-variant hover:text-on-surface flex items-center"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>

          {/* Category Tabs (All, Projects, Direct, Unread, Favourites, Archived) */}
          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {['all', 'projects', 'direct', 'unread', 'favourites', 'archived'].map((tab) => {
              const isArchived = tab === 'archived';
              const isProjects = tab === 'projects';
              const isUnread = tab === 'unread';
              const countBadge = isArchived ? archivedCount : (isUnread ? unreadCount : (isProjects ? projectsCount : null));
              const displayLabel = tab === 'projects' ? 'Projects' : tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap capitalize transition-colors duration-150 flex items-center gap-1.5 ${activeTab === tab
                    ? 'bg-primary text-on-primary font-medium shadow-xs'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                    }`}
                >
                  <span>{displayLabel}</span>
                  {countBadge > 0 && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === tab ? 'bg-black/15 text-on-primary' : 'bg-white/[0.1] text-primary'
                      }`}>
                      {countBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Archived Row entry when archived chats exist */}
          {archivedCount > 0 && activeTab !== 'archived' && (
            <button
              onClick={() => setActiveTab('archived')}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high/40 text-on-surface transition-colors duration-150 group"
            >
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg glass-icon-badge text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[15px]">archive</span>
                </div>
                <span className="font-headline-sm text-xs font-semibold group-hover:text-primary transition-colors">
                  Archived Chats
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold font-code-sm">
                {archivedCount}
              </span>
            </button>
          )}

          {/* Banner when viewing Archived tab */}
          {activeTab === 'archived' && (
            <div className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-primary text-[18px]">inventory_2</span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-on-surface">Archived ({archivedCount})</p>
                  <p className="text-[10px] text-on-surface-variant truncate">Hidden from main chats</p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('all')}
                className="px-2 py-1 rounded-lg glass-icon-btn text-[11px] font-medium text-primary hover:text-on-surface whitespace-nowrap"
              >
                ← All Chats
              </button>
            </div>
          )}
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          {filteredChats.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-2">
              <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">
                {chatSearchQuery.trim() ? 'search_off' : (activeTab === 'archived' ? 'inventory_2' : 'forum')}
              </span>
              <p className="text-xs font-semibold text-on-surface">
                {chatSearchQuery.trim()
                  ? `No conversations matching "${chatSearchQuery.trim()}"`
                  : (activeTab === 'archived' ? 'No archived chats' : 'No conversations yet')}
              </p>
              <p className="text-[11px] text-on-surface-variant">
                {chatSearchQuery.trim()
                  ? 'Try a different keyword or clear your search filter.'
                  : activeTab === 'archived'
                    ? 'Right-click any conversation and select "Archive" to move it here.'
                    : 'Start a personal chat or create a squad to get started.'}
              </p>
              {chatSearchQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => setChatSearchQuery('')}
                  className="px-3 py-1.5 rounded-xl glass-icon-btn text-primary text-xs font-medium hover:bg-surface-container transition-colors duration-150"
                >
                  Clear search
                </button>
              ) : activeTab !== 'archived' && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDirectChatModal(true)}
                    className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold shadow-xs hover:bg-white transition-colors duration-150 flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">chat</span>
                    <span>Start Personal Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateSquadModal(true)}
                    className="px-3 py-1.5 rounded-xl glass-icon-btn text-on-surface text-xs font-medium hover:text-primary transition-colors duration-150"
                  >
                    + Create Squad
                  </button>
                </div>
              )}
            </div>
          ) : (
            filteredChats.filter((c) => c && c.id).map((chat) => {
              const isSelected = selectedChat === chat.id;
              const visibleChatMsgs = filterVisibleChatMessages(chat.messages || []);
              const lastMsg = visibleChatMsgs[visibleChatMsgs.length - 1];
              const previewText = lastMsg?.text || (lastMsg?.title ? `Call: ${lastMsg.title}` : chat.description);

              return (
                <div
                  key={chat.id}
                  data-chat-id={chat.id}
                  onClick={() => {
                    setSelectedChat(chat.id);
                    if (chat.isUnread || (chat.unreadCount > 0)) {
                      store.markChatAsRead(chat.id);
                      const uid = currentUser?.id || currentUser?.dbId;
                      if (uid) store.markMessagesRead(chat.id, uid, currentUser?.name || 'Member');
                    }
                  }}
                  onContextMenu={(e) => handleOpenChatContextMenu(chat, e)}
                  className={`group relative flex items-start gap-3 p-2.5 rounded-2xl cursor-pointer transition-colors duration-150 ${isSelected
                    ? 'bg-surface-container text-on-surface border-l-2 border-primary shadow-xs'
                    : 'hover:bg-surface-container-low text-on-surface'
                    }`}
                >
                  <div className="relative flex-shrink-0">
                    {chat.type === 'direct' && chat.avatarUrl ? (
                      <img
                        src={chat.avatarUrl}
                        alt={chat.title}
                        className="w-10 h-10 rounded-full object-cover ring-1 ring-surface-container-high"
                      />
                    ) : chat.type === 'direct' ? (
                      <div className="w-10 h-10 rounded-full glass-icon-avatar bg-primary text-on-primary flex items-center justify-center font-headline-sm text-xs font-bold shadow-xs">
                        {chat.avatar || chat.title.slice(0, 2).toUpperCase()}
                      </div>
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${chat.isWarning
                          ? 'glass-icon-btn-active text-on-primary'
                          : 'glass-icon-btn text-primary'
                          }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">{chat.icon}</span>
                      </div>
                    )}
                    {chat.online && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" />
                    )}
                    {chat.isWarning && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-headline-sm text-label-md text-on-surface truncate font-medium">
                        {chat.title}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <span className={`font-code-sm text-code-sm ${chat.unreadCount > 0 ? 'text-primary font-semibold' : 'text-on-surface-variant/70'}`}>{lastMsg?.time || ''}</span>
                        {/* Dropdown Chevron Button (Revealed on hover, left-click opens menu) */}
                        <button
                          onClick={(e) => handleOpenChatMenu(chat, e)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                          title="Chat options"
                        >
                          <span className="material-symbols-outlined text-[18px]">keyboard_arrow_down</span>
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <p className={`font-body-sm text-body-sm truncate ${chat.unreadCount > 0 ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>{previewText}</p>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {chat.isArchived && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const isArch = store.toggleArchiveChat(chat.id);
                              showToastFeedback(isArch ? `Archived "${chat.title}"` : `Unarchived "${chat.title}"`);
                            }}
                            className="px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-semibold flex items-center gap-0.5 transition-colors duration-150"
                            title="Unarchive chat"
                          >
                            <span className="material-symbols-outlined text-[13px]">unarchive</span>
                            <span>Unarchive</span>
                          </button>
                        )}
                        {chat.isMuted && (
                          <span className="material-symbols-outlined text-[14px] text-on-surface-variant/70" title={`Muted (${chat.isMuted})`}>
                            notifications_off
                          </span>
                        )}
                        {chat.isPinned && (
                          <span className="material-symbols-outlined text-[14px] text-primary" title="Pinned chat">
                            push_pin
                          </span>
                        )}
                        {chat.isFavourite && (
                          <span className="material-symbols-outlined text-[14px] text-amber-500" title="Favourite chat">
                            favorite
                          </span>
                        )}
                        {(chat.isUnread || (chat.unreadCount > 0)) && (
                          chat.unreadCount > 0 ? (
                            <span
                              className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-on-primary font-code-sm text-[11px] font-bold flex items-center justify-center shadow-xs animate-in zoom-in-95 duration-150"
                              title={`${chat.unreadCount} unread message${chat.unreadCount > 1 ? 's' : ''}`}
                            >
                              {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                            </span>
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full bg-primary" title="Unread message" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }))}
        </div>
      </aside>

      {/* 2. MAIN CONVERSATION / VIDEO STAGE COLUMN */}
      <section className="flex flex-col flex-1 h-full min-w-0 bg-transparent border border-[var(--lp-line)] rounded-3xl relative overflow-hidden">
        {/* Dynamic Vector/Pattern Wallpaper Background Layer */}
        <div
          className={`chat-doodle-bg chat-wallpaper-${wallpaper}`}
          style={{ opacity: doodleOpacity }}
          aria-hidden="true"
        />
        {activeCall && activeCall.type === 'video' && !isCallMinimized ? (
          <GroupVideoCallStage
            chat={currentChat}
            callContext={activeCall.context}
            callParticipants={activeCall.participantObjects}
            invitedParticipantIds={activeCall.participantIds}
            onEndCall={handleEndVideoCall}
            isMinimized={false}
            setIsMinimized={setIsCallMinimized}
          />
        ) : !currentChat ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10">
            <div className="max-w-md w-full lp-rv-card p-8 rounded-3xl border border-[var(--rv-rim)] space-y-5">
              <div className="w-16 h-16 rounded-3xl glass-icon-badge flex items-center justify-center mx-auto shadow-md">
                <SquadMascot size={42} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-on-surface font-headline-md">
                  Welcome to Synapse, {currentUser.name}!
                </h2>
                <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                  You are not a member of any squads yet. Launch a new squad to begin collaborating with autonomous background AI agents, or invite your team members.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDirectChatModal(true)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold shadow-md hover:bg-white transition-colors duration-150 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">chat</span>
                  <span>Start Personal Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateSquadModal(true)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl glass-icon-btn text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors duration-150 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">group_add</span>
                  <span>Create Squad</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* SIMPLIFIED CONVERSATION-SCOPED HEADER */}
            <header className="flex-shrink-0 bg-[var(--lp-raised)] px-4 sm:px-5 py-3 border-b border-[var(--lp-line)] z-20 flex items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative flex-shrink-0">
                  {currentChat.type === 'direct' && currentChat.avatarUrl ? (
                    <img
                      src={currentChat.avatarUrl}
                      alt={currentChat.title}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20 shadow-xs"
                    />
                  ) : currentChat.type === 'direct' ? (
                    <div className="w-10 h-10 rounded-full glass-icon-avatar bg-primary text-on-primary flex items-center justify-center font-headline-sm text-xs font-bold shadow-xs">
                      {currentChat.avatar || currentChat.title.slice(0, 2).toUpperCase()}
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full glass-icon-btn-active flex items-center justify-center shadow-xs text-on-primary">
                      <span className="material-symbols-outlined text-[20px]">{currentChat.icon}</span>
                    </div>
                  )}
                  {currentChat.online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" title="Online" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h1 className="font-headline-sm text-headline-sm text-on-surface truncate font-semibold">
                      {currentChat.title}
                    </h1>
                    <button
                      onClick={() => setShowSecurityModal(true)}
                      className="text-on-surface-variant hover:text-primary transition-colors p-1.5 rounded-full glass-icon-btn"
                      title="Encrypted · Click for Security details"
                    >
                      <span className="material-symbols-outlined text-[15px] text-tertiary-fixed-dim">lock</span>
                    </button>
                  </div>

                  {/* Dynamic member count */}
                  <div className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant truncate">
                    <span>
                      {currentChat?.type === 'direct'
                        ? (currentChat?.online ? (
                          <span className="inline-flex items-center gap-1.5 text-primary font-medium text-xs">
                            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                            <span>Online</span>
                          </span>
                        ) : (
                          <span className="text-on-surface-variant text-xs flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-outline-variant" />
                            <span>{formatLastSeen(currentChat?.lastSeenAt)}</span>
                          </span>
                        ))
                        : `${(currentChat?.humans || []).length + (currentChat?.agents || []).length} members (${(currentChat?.humans || []).length} Humans, ${(currentChat?.agents || []).length} AI)`}
                    </span>
                    {(currentChat?.agents || []).length > 0 && (() => {
                      const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown', orchestratorStatus: 'unknown' };
                      const lastRouting = currentChat?.lastRoutingResult;

                      let aiBadgeDotClass = 'bg-[var(--lp-muted)]';
                      let aiBadgeText = 'AI Status Unknown';
                      let aiBadgeTitle = 'Checking AI backend and orchestration status…';

                      if (sysHealth.status === 'unavailable' || sysHealth.orchestratorStatus === 'unavailable') {
                        aiBadgeDotClass = 'bg-[var(--lp-danger)]';
                        aiBadgeText = 'AI Unavailable';
                        aiBadgeTitle = 'AI orchestrator backend is currently unreachable';
                      } else if (sysHealth.status === 'healthy') {
                        if (isSending) {
                          aiBadgeDotClass = 'bg-[var(--lp-warn)] animate-pulse motion-reduce:animate-none';
                          aiBadgeText = 'AI Processing…';
                          aiBadgeTitle = 'Evaluating message against agent triggers and routing policies';
                        } else if (lastRouting?.routingStatus === 'routed' && lastRouting?.selectedAgentIds?.length > 0) {
                          aiBadgeDotClass = 'bg-[var(--lp-ok)]';
                          aiBadgeText = `AI Active · ${lastRouting.selectedAgentIds.join(', ')}`;
                          aiBadgeTitle = `Active agents responded: ${lastRouting.selectedAgentIds.join(', ')}`;
                        } else if (lastRouting?.routingStatus === 'silenced' || lastRouting?.silenced) {
                          aiBadgeDotClass = 'bg-[var(--lp-muted)]';
                          aiBadgeText = 'AI Standby (Silenced)';
                          aiBadgeTitle = 'Last message evaluated: human-to-human / no agent trigger';
                        } else if (lastRouting?.routingStatus === 'error' || lastRouting?.processingStatus === 'failed') {
                          aiBadgeDotClass = 'bg-[var(--lp-danger)]';
                          aiBadgeText = 'AI Routing Error';
                          aiBadgeTitle = `Routing failed: ${lastRouting?.errorCode || 'pipeline error'}`;
                        } else {
                          aiBadgeDotClass = 'bg-[var(--lp-ok)]';
                          aiBadgeText = 'AI Online · Ready';
                          aiBadgeTitle = 'AI orchestrator is online and ready for mentions and deliberation';
                        }
                      }

                      return (
                        <>
                          <span>·</span>
                          <button
                            onClick={() => {
                              setDrawerTab('activity');
                              setIsDrawerOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors cursor-pointer group focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none rounded-full px-2 py-0.5 hover:bg-surface-container"
                            title={aiBadgeTitle}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${aiBadgeDotClass}`} />
                            <span className="group-hover:underline text-[12px]">
                              {aiBadgeText}
                            </span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Action buttons: strictly scoped to CURRENT conversation */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {/* Squad Policies & Governance Modal trigger (Owner & Admin only) */}
                {currentChat.type === 'group' && isAdminOrOwner && (
                  <button
                    onClick={() => setShowGovernanceModal(true)}
                    className="h-9 px-3 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors duration-150 glass-icon-btn text-primary hover:text-on-surface mr-1"
                    title="Squad Governance & Policy Controls"
                  >
                    <span className="material-symbols-outlined text-[18px]">policy</span>
                    <span className="hidden xl:inline text-xs font-semibold">Policies</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsMessageSearchOpen((prev) => !prev);
                    if (isMessageSearchOpen) setMessageSearchQuery('');
                  }}
                  aria-label="Search conversation"
                  className={`w-9 h-9 rounded-full flex items-center justify-center focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${isMessageSearchOpen
                    ? 'glass-icon-btn-active'
                    : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                    }`}
                  title="Search conversation"
                >
                  <span className="material-symbols-outlined text-[20px]">search</span>
                </button>

                {/* Chat-Scoped Audio Call */}
                <button
                  onClick={() => handleInitiateCall('voice')}
                  className="w-9 h-9 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  title={currentChat.type === 'direct' ? `Voice call ${currentChat.title}` : `Group voice call (${currentChat.title})`}
                >
                  <span className="material-symbols-outlined text-[20px]">call</span>
                </button>

                {/* Chat-Scoped Video Call */}
                <button
                  onClick={() => handleInitiateCall('video')}
                  className="w-9 h-9 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  title={currentChat.type === 'direct' ? `Video call ${currentChat.title}` : `Group video call (${currentChat.title})`}
                >
                  <span className="material-symbols-outlined text-[20px]">videocam</span>
                </button>

                {/* AI Team Button (Group only) */}
                {currentChat.type === 'group' && (
                  <button
                    onClick={() => {
                      if (isDrawerOpen && drawerTab === 'agents') {
                        setIsDrawerOpen(false);
                      } else {
                        setDrawerTab('agents');
                        setIsDrawerOpen(true);
                      }
                    }}
                    className={`h-9 px-3.5 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${isDrawerOpen && drawerTab === 'agents'
                      ? 'glass-icon-btn-active font-medium'
                      : 'glass-icon-btn text-on-surface'
                      }`}
                    title="View AI Team & Workforce"
                  >
                    <span className={`material-symbols-outlined text-[18px] ${isDrawerOpen && drawerTab === 'agents' ? 'text-secondary-fixed' : 'text-secondary'}`}>smart_toy</span>
                    <span className="hidden md:inline">AI Team</span>
                  </button>
                )}

                {/* AI Activity Button (if agents exist) */}
                {(currentChat?.agents || []).length > 0 && (
                  <button
                    onClick={() => {
                      if (isDrawerOpen && drawerTab === 'activity') {
                        setIsDrawerOpen(false);
                      } else {
                        setDrawerTab('activity');
                        setIsDrawerOpen(true);
                      }
                    }}
                    className={`h-9 px-3.5 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${isDrawerOpen && drawerTab === 'activity'
                      ? 'glass-icon-btn-active font-medium'
                      : 'glass-icon-btn text-on-surface'
                      }`}
                    title="View AI Activity & Telemetry"
                  >
                    <span className="material-symbols-outlined text-[18px]">insights</span>
                    <span className="hidden md:inline">Activity</span>
                  </button>
                )}

                {/* Group/Chat Info Toggle Button */}
                <button
                  onClick={() => {
                    if (isDrawerOpen && drawerTab === 'info') {
                      setIsDrawerOpen(false);
                    } else {
                      setDrawerTab('info');
                      setIsDrawerOpen(true);
                    }
                  }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${isDrawerOpen && drawerTab === 'info'
                    ? 'glass-icon-btn-active'
                    : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                    }`}
                  title="Group & Member Details"
                >
                  <span className="material-symbols-outlined text-[20px]">info</span>
                </button>
              </div>
            </header>

            {/* IN-CHAT MESSAGE SEARCH BAR */}
            {isMessageSearchOpen && (
              <div className="bg-surface-container-lowest border-b border-surface-container-high/60 px-4 py-2 flex items-center gap-2 z-20">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">search</span>
                <input
                  type="text"
                  autoFocus
                  value={messageSearchQuery}
                  onChange={(e) => setMessageSearchQuery(e.target.value)}
                  placeholder="Search loaded messages in this chat..."
                  className="flex-1 bg-transparent text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
                />
                {messageSearchQuery && (
                  <span className="text-[11px] text-on-surface-variant font-code-sm">
                    {messages.filter((m) => m?.text?.toLowerCase().includes(messageSearchQuery.trim().toLowerCase())).length} match(es)
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => { setIsMessageSearchOpen(false); setMessageSearchQuery(''); }}
                  aria-label="Close message search"
                  className="w-6 h-6 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            )}

            {/* ARCHIVED CHAT NOTICE BANNER */}
            {currentChat?.isArchived && (
              <div className="bg-[var(--lp-warn-soft)] border-b border-[var(--lp-warn)]/30 px-4 py-2 flex items-center justify-between gap-3 text-xs text-[var(--lp-ink)] z-20">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[var(--lp-warn)] text-[18px]">archive</span>
                  <span>This conversation is in your archives.</span>
                </div>
                <button
                  onClick={() => {
                    const isArch = store.toggleArchiveChat(currentChat.id);
                    showToastFeedback(isArch ? `Archived "${currentChat.title}"` : `Unarchived "${currentChat.title}"`);
                  }}
                  className="px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-white transition-colors duration-150 flex items-center gap-1 shadow-xs"
                >
                  <span className="material-symbols-outlined text-[14px]">unarchive</span>
                  <span>Unarchive Chat</span>
                </button>
              </div>
            )}

            {/* ACTIVE IN-CHAT AUDIO CALL FLOATING DOCK (If voice call is active in this chat) */}
            {activeCall && activeCall.type === 'voice' && (
              <div className="bg-primary text-on-primary px-4 py-2.5 flex items-center justify-between gap-3 shadow-md z-30 transition-colors duration-150">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="font-headline-sm text-body-md font-semibold truncate">
                      {activeCall.title}
                    </p>
                    <p className="font-code-sm text-[11px] opacity-80">
                      {formatTimer(activeCall.seconds)} · {activeCall.participants.length} connected
                    </p>
                  </div>
                </div>

                {/* In-Call Controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveCall((prev) => ({ ...prev, isMuted: !prev.isMuted }))}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150 ${activeCall.isMuted ? 'glass-dark-icon-btn-danger' : 'glass-dark-icon-btn'
                      }`}
                    title={activeCall.isMuted ? 'Unmute' : 'Mute'}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {activeCall.isMuted ? 'mic_off' : 'mic'}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveCall((prev) => ({ ...prev, isVideoOff: !prev.isVideoOff }))}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150 ${activeCall.isVideoOff ? 'glass-dark-icon-btn' : 'glass-dark-icon-btn-active'
                      }`}
                    title={activeCall.isVideoOff ? 'Start Video' : 'Stop Video'}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {activeCall.isVideoOff ? 'videocam_off' : 'videocam'}
                    </span>
                  </button>

                  <button
                    onClick={handleEndCall}
                    className="px-3 py-1.5 rounded-xl glass-dark-icon-btn-danger font-label-md text-label-sm font-semibold flex items-center gap-1 shadow-sm transition-colors duration-150"
                    title="End Call"
                  >
                    <span className="material-symbols-outlined text-[16px]">call_end</span>
                    <span>End Call</span>
                  </button>
                </div>
              </div>
            )}

            {/* PINNED MESSAGE BANNER */}
            {pinnedMessage && (
              <div
                onClick={() => {
                  const el = document.getElementById(`msg-${pinnedMessage.id}`);
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el.classList.add('ring-2', 'ring-primary', 'transition-colors duration-150');
                    setTimeout(() => el.classList.remove('ring-2', 'ring-primary'), 2000);
                  }
                }}
                className="bg-surface-container-low/95 border-b border-surface-container-high/80 px-4 py-2 flex items-center justify-between gap-3 shadow-2xs z-20 cursor-pointer hover:bg-surface-container transition-colors flex-shrink-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0">push_pin</span>
                  <div className="min-w-0 text-xs">
                    <span className="font-semibold text-primary mr-1">Pinned Message:</span>
                    <span className="font-medium text-on-surface mr-1">{pinnedMessage.sender}:</span>
                    <span className="text-on-surface-variant truncate italic">{pinnedMessage.text}</span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    store.togglePinMessage(selectedChat, pinnedMessage.id);
                    showToastFeedback('Message unpinned');
                  }}
                  className="w-6 h-6 rounded-md hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
                  title="Unpin message"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              </div>
            )}

            {/* CHAT MESSAGE CANVAS WITH AUTOMATIC & USER-AWARE SCROLLING */}
            <div
              ref={messagesContainerRef}
              onScroll={handleScroll}
              style={{ fontSize: `${fontScale}px` }}
              className="flex-1 overflow-y-auto px-4 sm:px-space-md lg:px-space-xl py-space-lg space-y-space-md bg-transparent min-w-0 relative z-10"
            >
              {/* LOADING STATE */}
              {isLoadingMessages && messages.length === 0 && (
                <div className="flex flex-col items-center justify-center min-h-[300px] text-center p-space-lg text-on-surface-variant space-y-3">
                  <span className="material-symbols-outlined text-[36px] text-primary animate-spin">
                    progress_activity
                  </span>
                  <p className="font-body-sm text-body-sm text-on-surface-variant font-medium">
                    Loading messages…
                  </p>
                </div>
              )}

              {/* LOAD EARLIER MESSAGES (Cursor Pagination) */}
              {messages.length > 0 && store.hasMoreHistory?.(selectedChat) && (
                <div className="flex justify-center py-2">
                  <button
                    onClick={handleLoadOlderMessages}
                    disabled={isLoadingOlder}
                    className="px-3.5 py-1.5 rounded-full bg-surface-container-high/60 hover:bg-surface-container-high text-[11px] font-label-sm text-on-surface-variant flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-xs cursor-pointer"
                    title="Fetch older messages from history"
                  >
                    <span className="whitespace-nowrap flex items-center gap-1.5">
                      {isLoadingOlder ? (
                        <>
                          <span className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin motion-reduce:animate-none" />
                          <span>Loading earlier…</span>
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[15px]">history</span>
                          <span>Load earlier</span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              )}

              {/* ERROR BANNER */}
              {chatError && (
                <div className="flex items-center justify-between gap-3 bg-error-container/40 border border-error/30 text-on-surface px-4 py-2.5 rounded-xl text-body-sm mb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-error text-[20px]">error_outline</span>
                    <span>{chatError}</span>
                  </div>
                  <button
                    onClick={() => {
                      setIsLoadingMessages(true);
                      setChatError(null);
                      apiService.messages.getMessages(selectedChat, currentUser?.id).then(({ data, error }) => {
                        setIsLoadingMessages(false);
                        if (!error && data) store.setSquadMessages(selectedChat, data);
                      });
                    }}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* EMPTY MESSAGES STATE */}
              {!isLoadingMessages && messages.length === 0 && (
                <div className="flex flex-col items-center justify-center min-h-[360px] text-center p-space-lg text-on-surface-variant space-y-space-sm">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-[32px]">chat_bubble_outline</span>
                  </div>
                  <div className="max-w-md space-y-1">
                    <h3 className="font-headline-md text-headline-md font-semibold text-on-surface">No messages in this chat</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Start the conversation with <span className="font-medium text-on-surface">{currentChat?.title || 'this squad'}</span> using the message box below.
                    </p>
                  </div>
                </div>
              )}

              {/* EMPTY MESSAGE SEARCH RESULTS STATE */}
              {!isLoadingMessages && messages.length > 0 && messageSearchQuery.trim() && messages.filter((m) => m && m.text?.toLowerCase().includes(messageSearchQuery.trim().toLowerCase())).length === 0 && (
                <div className="flex flex-col items-center justify-center min-h-[240px] text-center p-space-lg text-on-surface-variant space-y-2">
                  <span className="material-symbols-outlined text-[32px] opacity-50">search_off</span>
                  <p className="font-headline-sm text-sm font-semibold text-on-surface">
                    No messages matching "{messageSearchQuery.trim()}"
                  </p>
                  <button
                    type="button"
                    onClick={() => setMessageSearchQuery('')}
                    className="px-3 py-1 rounded-xl glass-icon-btn text-primary text-xs font-medium"
                  >
                    Clear search
                  </button>
                </div>
              )}

              {/* RENDER MESSAGES & CALL EVENTS */}
              {messages.filter(Boolean).filter((msg) => {
                if (!messageSearchQuery.trim()) return true;
                return msg.text?.toLowerCase().includes(messageSearchQuery.trim().toLowerCase()) ||
                  msg.sender?.toLowerCase().includes(messageSearchQuery.trim().toLowerCase());
              }).map((msg) => {
                // CALL EVENT IN CONVERSATION TIMELINE
                if (msg.type === 'call-event') {
                  const isMissed = msg.status === 'missed';
                  const isVideo = msg.callType === 'video';

                  return (
                    <div key={msg.id} className="flex justify-center my-2">
                      <div className="bg-surface-container-low border border-surface-container rounded-2xl px-4 py-2.5 shadow-xs flex items-center justify-between gap-4 max-w-md w-full">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${isMissed ? 'bg-[var(--lp-danger-soft)] text-[var(--lp-danger)]' : 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)]'
                            }`}>
                            <span className="material-symbols-outlined text-[18px]">
                              {isMissed ? 'call_missed' : (isVideo ? 'videocam' : 'call')}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-headline-sm text-body-md font-semibold text-on-surface truncate">
                              {msg.title}
                            </p>
                            <p className="font-code-sm text-code-sm text-on-surface-variant flex items-center gap-1.5 flex-wrap">
                              <span>{msg.time}</span>
                              {msg.duration && <span>· {msg.duration}</span>}
                              {msg.participantCount && <span>· {msg.participantCount} participants</span>}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleInitiateCall(msg.callType || 'voice')}
                          className="px-3 py-1 rounded-lg bg-surface-container-highest hover:bg-surface-variant text-primary font-label-sm text-label-sm font-medium flex items-center gap-1 transition-colors flex-shrink-0"
                        >
                          <span className="material-symbols-outlined text-[14px]">call</span>
                          <span>Call again</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                // ACTIONABLE DECISION CARD
                if (msg.type === 'decision-card') {
                  const isResolved = msg.status === 'resolved';
                  return (
                    <section key={msg.id} className="max-w-xl sm:max-w-2xl mx-auto w-full bg-surface-container-low rounded-2xl p-space-md shadow-xs border border-surface-container-high transition-colors duration-150">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-surface-container/70 gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-secondary text-[20px]">balance</span>
                          <h2 className="font-headline-sm text-label-md text-on-surface font-semibold">
                            {msg.title}
                          </h2>
                        </div>
                        <span className={`px-2 py-0.5 rounded font-code-sm text-code-sm font-medium ${isResolved ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-secondary-fixed text-on-secondary-fixed'
                          }`}>
                          {isResolved ? 'Resolved' : 'Requires Engineer Input'}
                        </span>
                      </div>
                      <p className="font-body-md text-body-md text-on-surface-variant mb-3 leading-relaxed">
                        {isResolved
                          ? (msg.resolutionText || 'Decision marked as resolved by engineering lead.')
                          : msg.summary}
                      </p>
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <button
                          onClick={() => setArbitrateModal(true)}
                          className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md transition-colors"
                        >
                          Compare Matrix
                        </button>
                        {!isResolved ? (
                          <button
                            onClick={() => store.updateMessage(selectedChat, msg.id, { status: 'resolved' })}
                            className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-md text-label-md flex items-center gap-1.5 shadow-xs transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">gavel</span>
                            <span>Arbitrate Decision</span>
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-lg bg-surface-container font-code-sm text-code-sm text-primary font-medium flex items-center gap-1">
                            <span className="material-symbols-outlined text-[15px] text-emerald-600">check_circle</span>
                            Decision Recorded
                          </span>
                        )}
                      </div>
                    </section>
                  );
                }

                // ACTIONABLE PROPOSAL CARD
                if (msg.type === 'proposal-card') {
                  const isApproved = msg.status === 'approved';
                  return (
                    <section key={msg.id} className="max-w-xl sm:max-w-2xl mx-auto w-full bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-surface-container-high/60 transition-colors duration-150">
                      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] flex items-center justify-center text-xs">
                            <span className="material-symbols-outlined text-[15px]">bolt</span>
                          </span>
                          <h2 className="font-headline-sm text-label-md text-on-surface font-semibold">
                            Action Proposal · GitHub Issue
                          </h2>
                        </div>
                        <span className="font-code-sm text-code-sm text-on-surface-variant/70">
                          {msg.issueNumber}
                        </span>
                      </div>
                      <div className="bg-surface-container-low rounded-xl p-3 mb-3 border border-surface-container/60">
                        <p className="font-headline-sm text-body-md font-medium text-on-surface mb-1">
                          {msg.title}
                        </p>
                        <div className="flex items-center gap-3 font-code-sm text-code-sm text-on-surface-variant flex-wrap">
                          <span>Repository: <strong className="text-on-surface font-medium">{msg.repo}</strong></span>
                          <span>Priority: <span className="text-secondary font-medium">{msg.priority}</span></span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {isApproved ? 'Action executed on GitHub' : 'Requires engineer sign-off'}
                        </span>
                        <div className="flex items-center gap-2">
                          {!isApproved ? (
                            <>
                              <button
                                onClick={() => store.updateMessage(selectedChat, msg.id, { status: 'rejected' })}
                                className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container font-label-md text-label-sm transition-colors"
                              >
                                Reject
                              </button>
                              <button
                                onClick={() => store.updateMessage(selectedChat, msg.id, { status: 'approved' })}
                                className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-sm shadow-xs flex items-center gap-1.5 transition-colors"
                              >
                                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                <span>Approve & Execute</span>
                              </button>
                            </>
                          ) : (
                            <span className="px-3 py-1.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-code-sm font-semibold flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[15px]">check</span>
                              {msg.issueNumber ? `Issue Created #${msg.issueNumber}` : 'Action Approved & Executed'}
                            </span>
                          )}
                        </div>
                      </div>
                    </section>
                  );
                }

                // TASK CHIP
                if (msg.type === 'task-chip') {
                  return (
                    <div key={msg.id} className="max-w-xl sm:max-w-2xl mx-auto w-full bg-surface-container-low/60 rounded-xl px-3.5 py-2 border border-surface-container flex items-center justify-between gap-3 text-body-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-primary text-[18px] flex-shrink-0">task_alt</span>
                        <span className="text-on-surface font-medium truncate">{msg.title}</span>
                      </div>
                      <button
                        onClick={() => showToastFeedback(`${msg.title || 'Task'} · assigned to ${msg.assignee || 'Squad Agent'}`)}
                        className="text-primary hover:underline font-label-sm text-label-sm font-medium flex-shrink-0"
                      >
                        View
                      </button>
                    </div>
                  );
                }

                // INLINE SYSTEM / ORCHESTRATION EVENT
                if (msg.type === 'inline-event') {
                  return (
                    <div key={msg.id} className="flex justify-center my-2.5">
                      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-low border border-surface-container text-body-sm text-on-surface-variant text-[11px] shadow-xs">
                        <span
                          className="font-bold text-[14px]"
                          style={{ color: msg.eventColor || 'var(--lp-agent)' }}
                        >
                          {msg.icon || '✦'}
                        </span>
                        <span className="font-semibold text-on-surface">{msg.text}</span>
                        {msg.badge && (
                          <>
                            <span className="text-outline-variant">·</span>
                            <span className="font-code-sm text-[10px] text-on-surface-variant">{msg.badge}</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                }

                // AGENT MESSAGE WITH DISTINCT STABLE AGENT-SPECIFIC IDENTITY & ACCENT
                if (msg.isAgent || msg.is_agent || isAgentMessage(msg)) {
                  const isSelected = selectedMessageIds.has(msg.id);
                  return (
                    <AgentMessageBubble
                      key={msg.id}
                      msg={msg}
                      selectionMode={selectionMode}
                      isSelected={isSelected}
                      onToggleSelect={toggleMessageSelection}
                      onOpenContextMenu={(message, position) =>
                        setMessageContextMenuState({ message, position })
                      }
                      onJumpToReply={(replyId) => {
                        const el = document.getElementById(`msg-${replyId}`);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          el.classList.add('ring-2', 'ring-primary', 'transition-colors duration-150');
                          setTimeout(() => el.classList.remove('ring-2', 'ring-primary'), 2000);
                        }
                      }}
                      onApproveAction={handleApproveAction}
                      onRejectAction={handleRejectAction}
                      feedbackRating={feedbackByMessage[msg.id] || null}
                      feedbackSubmitting={feedbackSubmittingIds.has(msg.id)}
                      feedbackError={feedbackErrorByMessage[msg.id] || null}
                      feedbackUnavailable={feedbackTableMissing}
                      onFeedback={handleAgentFeedback}
                    />
                  );
                }

                // STANDARD HUMAN MESSAGE (Self or Team member)
                const isSelected = selectedMessageIds.has(msg.id);
                const humanInitials = msg.sender ? msg.sender.slice(0, 2).toUpperCase() : 'ME';
                return (
                  <article
                    key={msg.id}
                    id={`msg-${msg.id}`}
                    className={`flex items-start ${msg.isSelf ? 'justify-end' : 'justify-start'} gap-2 my-2 group/msg-row`}
                  >
                    {selectionMode && !msg.isSelf && (
                      <div
                        onClick={() => toggleMessageSelection(msg.id)}
                        className="pt-3 pr-2.5 cursor-pointer flex-shrink-0"
                      >
                        <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors duration-150 ${isSelected
                          ? 'bg-[var(--lp-agent)] border-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                          : 'border-[var(--lp-line-2)] bg-[var(--lp-sunken)] text-transparent'
                          }`}>
                          <span className="material-symbols-outlined text-[15px]">check</span>
                        </div>
                      </div>
                    )}

                    {/* Round initials avatar for other human team members */}
                    {!msg.isSelf && (
                      <div
                        className="w-7 h-7 rounded-full bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] border border-[var(--lp-agent)]/30 flex items-center justify-center font-bold text-[11px] flex-shrink-0 shadow-xs mt-0.5"
                        title={msg.sender}
                        aria-hidden="true"
                      >
                        {humanInitials}
                      </div>
                    )}

                    <div
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setMessageContextMenuState({
                          message: msg,
                          position: { x: e.clientX, y: e.clientY }
                        });
                      }}
                      className={`max-w-xl sm:max-w-2xl ${msg.status === 'failed'
                        ? 'bg-[var(--lp-danger-soft)] border-[var(--lp-danger)] text-[var(--lp-danger)] rounded-2xl rounded-br-xs'
                        : msg.isSelf
                          ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] border border-[var(--lp-agent)] rounded-2xl rounded-br-xs'
                          : 'bg-[var(--lp-sunken)] text-[var(--lp-ink)] border border-[var(--lp-line-2)] rounded-2xl rounded-bl-xs'
                        } p-3.5 sm:p-4 border relative group transition-colors duration-150 shadow-xs`}
                    >
                      {/* Hover Dropdown Chevron Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setMessageContextMenuState({
                            message: msg,
                            position: { x: rect.right - 180, y: rect.bottom + 4 }
                          });
                        }}
                        className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs z-10 ${msg.isSelf
                          ? 'bg-black/10 hover:bg-black/20 text-on-primary'
                          : 'bg-white/10 hover:bg-white/20 text-on-surface-variant hover:text-on-surface'
                          }`}
                        title="Message options"
                      >
                        <span className="material-symbols-outlined text-[16px]">keyboard_arrow_down</span>
                      </button>

                      <div className="flex items-center justify-between gap-3 mb-1 pr-6">
                        <div className="flex items-center gap-2">
                          <span className={`font-headline-sm text-label-md font-semibold ${msg.isSelf ? 'text-on-primary' : 'text-primary'
                            }`}>
                            {msg.sender}
                          </span>
                          {msg.role && (
                            <span className={`font-normal text-body-sm hidden sm:inline ${msg.isSelf ? 'text-on-primary/70' : 'text-on-surface-variant'
                              }`}>
                              ({msg.role})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {msg.isPinned && (
                            <span className={`material-symbols-outlined text-[14px] ${msg.isSelf ? 'text-on-primary' : 'text-primary'}`} title="Pinned message">
                              push_pin
                            </span>
                          )}
                          {msg.isStarred && (
                            <span className="material-symbols-outlined text-[14px] text-amber-400" title="Starred message">
                              star
                            </span>
                          )}
                          <span className={`font-code-sm text-code-sm ${msg.isSelf ? 'text-on-primary/70' : 'text-on-surface-variant/80'}`}>{msg.time}</span>
                        </div>
                      </div>

                      {/* Forwarded banner if message was forwarded */}
                      {msg.forwarded && (
                        <div className="flex items-center gap-1 text-[11px] italic text-on-surface-variant/80 mb-1.5 font-body-sm">
                          <span className="material-symbols-outlined text-[13px]">forward</span>
                          <span>Forwarded</span>
                        </div>
                      )}

                      {/* Quoted Reply Snippet */}
                      {msg.replyTo && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            const el = document.getElementById(`msg-${msg.replyTo.id}`);
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              el.classList.add('ring-2', 'ring-primary', 'transition-colors duration-150');
                              setTimeout(() => el.classList.remove('ring-2', 'ring-primary'), 2000);
                            }
                          }}
                          className="mb-2 p-2 rounded-xl bg-surface-container-low/80 border-l-3 border-l-primary/80 border border-surface-container/60 cursor-pointer hover:bg-surface-container transition-colors text-xs"
                        >
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-primary mb-0.5">
                            <span className="material-symbols-outlined text-[13px]">reply</span>
                            <span>{msg.replyTo.sender}</span>
                          </div>
                          <p className="text-on-surface-variant truncate italic text-[11.5px]">
                            {msg.replyTo.text}
                          </p>
                        </div>
                      )}

                      <p className={`font-body-md text-body-md leading-relaxed whitespace-pre-line ${msg.isSelf ? 'text-on-primary' : 'text-on-surface'}`}>{msg.text}</p>

                      {/* Failed state error badge and manual Retry action */}
                      {msg.status === 'failed' && (
                        <div className="mt-2.5 pt-2 border-t border-red-500/40 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 text-xs text-red-200">
                            <span className="material-symbols-outlined text-[16px] text-red-400">error</span>
                            <span className="font-medium line-clamp-1">{msg.error || 'Failed to send'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {msg.isRetryable !== false && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRetryMessage(msg);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-label-md text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                                title="Retry sending message"
                              >
                                <span className="material-symbols-outlined text-[14px]">refresh</span>
                                <span>Retry</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                store.deleteMessage(selectedChat, msg.id);
                              }}
                              className="px-2 py-1 rounded-lg bg-surface-container-high/60 hover:bg-surface-container-highest text-red-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                              title="Discard failed message"
                            >
                              <span className="material-symbols-outlined text-[14px]">delete</span>
                              <span>Discard</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Message Reactions Pills */}
                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                          {Object.entries(msg.reactions).map(([emoji, users]) => {
                            const userIdentifier = currentUser?.username || currentUser?.name || 'User';
                            const userAlts = [currentUser?.name, currentUser?.username, currentUser?.id].filter(Boolean);
                            const hasReacted = (users || []).some(
                              (u) => userAlts.includes(u)
                            );
                            return (
                              <button
                                key={emoji}
                                onClick={() => store.toggleReaction(selectedChat, msg.id, emoji, userIdentifier, userAlts)}
                                className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 transition-colors duration-150 ${hasReacted
                                  ? 'bg-primary/15 text-primary border border-primary/30 font-semibold shadow-2xs'
                                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high border border-surface-container-high'
                                  }`}
                                title={`Reacted by: ${(users || []).join(', ')}`}
                              >
                                <span>{emoji}</span>
                                <span className="text-[10px] font-semibold">{users.length}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Hover Quick Reaction Toolbar */}
                      <div className="absolute -top-3 right-10 hidden group-hover:flex items-center gap-1 bg-[var(--lp-raised)] border border-[var(--lp-line-2)] shadow-md rounded-full px-1.5 py-0.5 z-20">
                        {[
                          { key: 'up', label: 'thumbs up', emoji: String.fromCodePoint(0x1F44D) },
                          { key: 'heart', label: 'heart', emoji: String.fromCodePoint(0x2764, 0xFE0F) },
                          { key: 'rocket', label: 'rocket', emoji: String.fromCodePoint(0x1F680) },
                          { key: 'eyes', label: 'eyes', emoji: String.fromCodePoint(0x1F440) },
                          { key: 'target', label: 'target', emoji: String.fromCodePoint(0x1F3AF) }
                        ].map((item) => {
                          const userIdentifier = currentUser?.username || currentUser?.name || 'User';
                          const userAlts = [currentUser?.name, currentUser?.username, currentUser?.id].filter(Boolean);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => store.toggleReaction(selectedChat, msg.id, item.emoji, userIdentifier, userAlts)}
                              className="hover:scale-125 motion-reduce:hover:scale-100 transition-transform duration-150 p-1 text-xs"
                              title={`React with ${item.label}`}
                              aria-label={`React with ${item.label}`}
                            >
                              <span aria-hidden="true">{item.emoji}</span>
                            </button>
                          );
                        })}
                      </div>

                      {msg.isSelf && msg.status !== 'failed' && (() => {
                        if (msg.status === 'sending' || msg.status === 'pending') {
                          return (
                            <div className="flex items-center justify-end gap-1 mt-1">
                              <span
                                className="text-[11px] text-on-primary/70 italic flex items-center gap-1 font-body-sm"
                                title="Sending to server..."
                              >
                                <span className="material-symbols-outlined text-[13px] animate-spin">
                                  progress_activity
                                </span>
                                <span>Sending...</span>
                              </span>
                            </div>
                          );
                        }

                        const currentUid = currentUser?.id || currentUser?.dbId || 'user';
                        const rawReadBy = Array.isArray(msg.readBy) ? msg.readBy : Array.isArray(msg.read_by) ? msg.read_by : [];
                        const rawDeliveredTo = Array.isArray(msg.deliveredTo) ? msg.deliveredTo : Array.isArray(msg.delivered_to) ? msg.delivered_to : [];
                        const senderId = msg.senderId || msg.sender_id || currentUid;

                        const otherReaders = rawReadBy.filter((r) => r && (r.user_id !== currentUid && r.userId !== currentUid) && (r.user_id !== senderId && r.userId !== senderId));
                        const otherDelivered = rawDeliveredTo.filter((d) => d && (d.user_id !== currentUid && d.userId !== currentUid) && (d.user_id !== senderId && d.userId !== senderId));
                        const isRead = otherReaders.length > 0;
                        const isDelivered = otherDelivered.length > 0 || isRead;

                        return (
                          <div className="flex items-center justify-end gap-1 mt-1">
                            {isRead ? (
                              // Double Blue Tick (Seen / Read by recipient)
                              <span
                                className="material-symbols-outlined text-[16px] text-primary transition-colors font-medium"
                                title={`Read by ${otherReaders.map((r) => r.user_name || r.userName || 'Recipient').join(', ')}`}
                              >
                                done_all
                              </span>
                            ) : isDelivered ? (
                              // Double Grey Tick (Delivered to recipient device)
                              <span
                                className="material-symbols-outlined text-[16px] text-outline transition-colors"
                                title={`Delivered to ${otherDelivered.map((d) => d.user_name || d.userName || 'Recipient').join(', ')}`}
                              >
                                done_all
                              </span>
                            ) : (
                              // Single Grey Tick (Logged locally)
                              <span
                                className="material-symbols-outlined text-[16px] text-outline transition-colors"
                                title="Logged locally"
                              >
                                done
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {selectionMode && msg.isSelf && (
                      <div
                        onClick={() => toggleMessageSelection(msg.id)}
                        className="pt-3 pl-2.5 cursor-pointer flex-shrink-0"
                      >
                        <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors duration-150 ${isSelected
                          ? 'bg-primary border-primary text-on-primary shadow-2xs'
                          : 'border-surface-container-highest bg-surface-container-low text-transparent'
                          }`}>
                          <span className="material-symbols-outlined text-[15px]">check</span>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Live agent thinking indicator (squad-scoped agent_runs) */}
              <AgentThinkingIndicator runs={activeAgentRuns} error={agentRunsError} />

              {/* Auto-scroll bottom anchor */}
              <div ref={messagesEndRef} className="h-1" />
            </div>

            {/* FLOATING "NEW MESSAGES ↓" PILL */}
            {hasUnreadBelow && (
              <button
                onClick={() => scrollToBottom('smooth')}
                className="absolute bottom-20 right-6 sm:right-10 z-30 glass-icon-btn-active text-on-primary px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 font-label-md text-label-sm transition-colors duration-150 animate-pulse motion-reduce:animate-none whitespace-nowrap"
                title="Jump to latest message"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                <span className="whitespace-nowrap">New messages</span>
              </button>
            )}

            {/* ULTRA-CLEAN MESSAGE COMPOSER & SELECTION BAR */}
            <footer className="flex-shrink-0 bg-[var(--lp-raised)] p-3 sm:p-3.5 border-t border-[var(--lp-line)] z-20 min-w-0">
              {selectionMode ? (
                <div className="flex items-center justify-between gap-3 bg-surface-container-low px-4 py-2.5 rounded-2xl border border-surface-container shadow-xs animate-in slide-in-from-bottom-2 duration-150">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedMessageIds.size === messages.length) {
                          setSelectedMessageIds(new Set());
                        } else {
                          setSelectedMessageIds(new Set(messages.map((m) => m.id)));
                        }
                      }}
                      className="flex items-center gap-1.5 text-xs font-medium text-on-surface hover:text-primary transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {selectedMessageIds.size === messages.length && messages.length > 0 ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                      <span>{selectedMessageIds.size === messages.length && messages.length > 0 ? 'Deselect All' : 'Select All'}</span>
                    </button>
                    <span className="text-body-sm font-semibold text-on-surface">
                      {selectedMessageIds.size} {selectedMessageIds.size === 1 ? 'message' : 'messages'} selected
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const selectedMsgs = messages.filter((m) => selectedMessageIds.has(m.id));
                        const joinedText = selectedMsgs.map((m) => `[${m.sender}]: ${m.text}`).join('\n');
                        navigator.clipboard.writeText(joinedText);
                        showToastFeedback(`Copied ${selectedMsgs.length} messages`);
                        setSelectionMode(false);
                        setSelectedMessageIds(new Set());
                      }}
                      disabled={selectedMessageIds.size === 0}
                      className="px-3.5 py-1.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-xs font-medium disabled:opacity-40 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">content_copy</span>
                      <span>Copy</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDialog({
                          isOpen: true,
                          title: `Delete ${selectedMessageIds.size} Messages`,
                          message: `Delete ${selectedMessageIds.size} selected messages from your chat? Other participants will still be able to see them.`,
                          confirmLabel: 'Delete for me',
                          isDanger: true,
                          onConfirm: async () => {
                            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                            const idsArray = Array.from(selectedMessageIds);
                            await handleBulkDeleteForMe(idsArray, selectedChat);
                          }
                        });
                      }}
                      disabled={selectedMessageIds.size === 0}
                      className="px-3.5 py-1.5 rounded-xl bg-red-600/15 hover:bg-red-600/25 text-red-500 font-label-md text-xs font-semibold disabled:opacity-40 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      <span>Delete</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectionMode(false);
                        setSelectedMessageIds(new Set());
                      }}
                      className="px-3 py-1.5 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-xs transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : currentChat.type === 'group' && currentChat.governance?.adminOnlyMessaging && !isAdminOrOwner ? (
                <div className="flex items-center justify-between gap-3 bg-amber-500/10 border border-amber-500/20 text-amber-900 px-4 py-3 rounded-2xl text-xs font-medium">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px] text-amber-700">campaign</span>
                    </div>
                    <div>
                      <p className="font-semibold text-body-sm text-on-surface">Broadcast / Announcement Mode Active</p>
                      <p className="text-on-surface-variant text-[11px]">Only Squad Admins and the Squad Owner can send messages. Regular members can read and react with emojis.</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--lp-sunken)] text-[var(--lp-muted)] text-[11px] font-medium flex-shrink-0">
                    Read only
                  </span>
                </div>
              ) : (
                <div>
                  {/* Replying Quote Banner */}
                  {replyingTo && (
                    <div className="mb-2 p-2.5 rounded-2xl bg-surface-container-low border-l-4 border-l-primary border border-surface-container/70 flex items-center justify-between gap-3 shadow-xs animate-in slide-in-from-bottom-2 duration-150">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[18px] flex-shrink-0">reply</span>
                        <div className="min-w-0 text-xs">
                          <p className="font-semibold text-primary truncate">Replying to {replyingTo.sender}</p>
                          <p className="text-on-surface-variant truncate max-w-md italic">"{replyingTo.text}"</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="w-6 h-6 rounded-full hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer flex-shrink-0"
                        title="Cancel reply"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  )}

                  {/* @MENTION AUTOCOMPLETE POPOVER */}
                  {mentionQuery !== null && filteredMentionAgents.length > 0 && (
                    <div
                      className="absolute bottom-full left-4 right-4 mb-2 bg-[var(--lp-raised)] border border-[var(--lp-line-2)] rounded-2xl shadow-lg overflow-hidden z-30 p-1.5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 duration-150"
                      role="listbox"
                      aria-label="Agent mention suggestions"
                    >
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-[var(--lp-muted)] flex items-center justify-between border-b border-[var(--lp-line)]">
                        <span>Executable AI Agents</span>
                        <span className="text-[10px] text-[var(--lp-agent)]">Tab/Enter to select</span>
                      </div>
                      <div className="py-1 space-y-0.5">
                        {filteredMentionAgents.map((agent, idx) => {
                          const isSelected = idx === mentionSelectedIndex;
                          return (
                            <button
                              key={agent.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectMentionAgent(agent);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors duration-150 cursor-pointer ${isSelected ? 'bg-[var(--lp-raised-2)] text-[var(--lp-ink)]' : 'text-[var(--lp-muted)] hover:bg-[var(--lp-sunken)] hover:text-[var(--lp-ink)]'
                                }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                                  style={{ backgroundColor: agent.accentColor }}
                                >
                                  <span className="material-symbols-outlined text-[16px]">{agent.icon}</span>
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-semibold text-xs text-[var(--lp-ink)]">{agent.name}</span>
                                    <span className="text-[var(--lp-agent)] font-mono text-[11px]">{agent.handle}</span>
                                  </div>
                                  <p className="text-[11px] text-[var(--lp-muted)] line-clamp-1">{agent.role}</p>
                                </div>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30 font-medium">
                                Executable
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quick @Agent Mention Chips Bar */}
                  <div className="flex items-center gap-1.5 pb-2 overflow-x-auto no-scrollbar" aria-label="Mention an AI agent">
                    <span className="text-[11px] text-[var(--lp-muted)] font-medium pl-1 flex items-center gap-1 flex-shrink-0">
                      <span className="material-symbols-outlined text-[13px] text-[var(--lp-agent)]">alternate_email</span>
                      <span>Mention:</span>
                    </span>
                    {[
                      { id: 'tech-lead', name: 'TechLead' },
                      { id: 'qa-agent', name: 'QAAgent' },
                      { id: 'product-mgr', name: 'ProductMgr' }
                    ].map((ag) => (
                      <button
                        key={ag.id}
                        type="button"
                        onClick={() => {
                          setMessageInput((prev) => (prev ? `${prev.trimEnd()} @${ag.id} ` : `@${ag.id} `));
                          messageInputRef.current?.focus();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-line-2)] hover:border-[var(--lp-agent)]/40 text-[11px] text-[var(--lp-ink-2)] transition-colors duration-150 flex-shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed"
                        title={`Mention @${ag.id}`}
                      >
                        <span
                          className="w-3.5 h-3.5 flex items-center justify-center text-[10px] bg-[var(--lp-agent-soft)] text-[var(--lp-agent)]"
                          style={{ borderRadius: 'var(--lp-agent-radius, 30% 30% 30% 9%)' }}
                        >
                          <span className="material-symbols-outlined text-[10px]">smart_toy</span>
                        </span>
                        <span>@{ag.name}</span>
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSendMessage}
                    className="flex items-center gap-2 bg-[var(--lp-sunken)] rounded-2xl px-3.5 py-1.5 border border-[var(--lp-line-2)] focus-within:border-[var(--lp-agent)] focus-within:ring-2 focus-within:ring-[var(--lp-agent)]/30 transition-colors duration-150"
                  >
                    {/* Attachment Button */}
                    <button
                      type="button"
                      onClick={() => showToastFeedback('File attachments are not connected yet.')}
                      aria-label="Attachments not connected yet"
                      className="w-8 h-8 rounded-lg text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)]"
                      title="Attachments are not connected yet"
                    >
                      <span className="material-symbols-outlined text-[19px]">add</span>
                    </button>

                    {/* Text Input */}
                    <textarea
                      ref={messageInputRef}
                      value={messageInput}
                      onChange={handleMessageInputChange}
                      onKeyDown={(e) => {
                        if (mentionQuery !== null && filteredMentionAgents.length > 0) {
                          if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            setMentionSelectedIndex((prev) => (prev + 1) % filteredMentionAgents.length);
                            return;
                          }
                          if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            setMentionSelectedIndex((prev) => (prev - 1 + filteredMentionAgents.length) % filteredMentionAgents.length);
                            return;
                          }
                          if (e.key === 'Enter' || e.key === 'Tab') {
                            e.preventDefault();
                            handleSelectMentionAgent(filteredMentionAgents[mentionSelectedIndex]);
                            return;
                          }
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            setMentionQuery(null);
                            return;
                          }
                        }
                        if (e.key === 'Enter') {
                          if (enterToSend && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          } else if (!enterToSend && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }
                      }}
                      className="w-full bg-transparent border-0 font-body-md text-xs sm:text-sm text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] resize-none focus:outline-none min-h-[36px] max-h-32 py-1.5"
                      placeholder={enterToSend ? `Message ${currentChat.title}… (type @ for agents)` : `Message ${currentChat.title}… (Ctrl+Enter to send, @ for agents)`}
                      rows={1}
                    />

                    {/* Voice Input */}
                    <button
                      type="button"
                      onClick={() => showToastFeedback('Voice notes are not connected yet.')}
                      aria-label="Voice notes not connected yet"
                      className="w-8 h-8 rounded-lg text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)]"
                      title="Voice notes are not connected yet"
                    >
                      <span className="material-symbols-outlined text-[19px]">mic</span>
                    </button>

                    {/* Send Button */}
                    <button
                      type="submit"
                      disabled={!messageInput.trim() || isSending}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none ${messageInput.trim() && !isSending
                        ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] hover:bg-[var(--lp-agent-2)] shadow-xs cursor-pointer'
                        : 'bg-[var(--lp-raised-2)] text-[var(--lp-muted)]'
                        }`}
                      title={enterToSend ? "Send message (Enter)" : "Send message (Ctrl+Enter)"}
                    >
                      {isSending ? (
                        <span className="material-symbols-outlined text-[18px] animate-spin motion-reduce:animate-none">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined text-[18px]">send</span>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </footer>

            {/* FLOATING PICTURE-IN-PICTURE FOR MINIMIZED VIDEO CALL */}
            {activeCall && activeCall.type === 'video' && isCallMinimized && (
              <GroupVideoCallStage
                chat={currentChat}
                callContext={activeCall.context}
                callParticipants={activeCall.participantObjects}
                invitedParticipantIds={activeCall.participantIds}
                onEndCall={handleEndVideoCall}
                isMinimized={true}
                setIsMinimized={setIsCallMinimized}
              />
            )}
          </>
        )}
      </section>

      {/* 3. CONVERSATION-SCOPED DETAILS & ACTIVITY PANEL (RIGHT DRAWER) */}
      {currentChat && (
        <RightContextualPanel
          chat={currentChat}
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          activeTab={drawerTab}
          setActiveTab={setDrawerTab}
          onOpenManagePool={() => setShowManagePoolModal(true)}
          onAddHumanMember={() => setAddMemberModal(true)}
          onStartCall={handleInitiateCall}
        />
      )}

      {/* MODAL: MANAGE AGENT POOL */}
      {showManagePoolModal && currentChat && (
        <ManageAgentPoolModal
          chat={currentChat}
          currentUser={currentUser}
          isAdminOrOwner={isAdminOrOwner}
          onClose={() => setShowManagePoolModal(false)}
          onSave={(newAgentIds) => {
            store.updatePermanentPool(selectedChat, newAgentIds);
          }}
        />
      )}

      {/* MODAL: GROUP CALL PARTICIPANT SELECTION (Strictly scoped to current group) */}
      {groupCallModal && currentChat && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="lp-rv-card rounded-2xl max-w-md w-full p-space-lg border border-[var(--rv-rim)] space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">
                    {pendingCallType === 'video' ? 'videocam' : 'call'}
                  </span>
                </div>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Start Group {pendingCallType === 'video' ? 'Video' : 'Voice'} Call
                </h3>
              </div>
              <button
                onClick={() => setGroupCallModal(false)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Invite members from <strong className="text-on-surface font-semibold">{currentChat.title}</strong> to this call:
            </p>

            {/* Scoped Member Checkbox List (Eligible non-self group members) */}
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {(currentChat?.humans || [])
                .filter(Boolean)
                .filter((member) => !member?.isSelf)
                .map((member) => {
                  const memberId = member?.id || member?.username || member?.name;
                  const isSelected = selectedCallMembers.includes(memberId);
                  return (
                    <label
                      key={memberId}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-colors duration-150 ${isSelected
                        ? 'bg-primary-container/10 border-primary text-on-surface'
                        : 'bg-surface-container-low border-surface-container text-on-surface-variant'
                        }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-semibold">
                          {member.avatar}
                        </div>
                        <div>
                          <p className="font-headline-sm text-body-sm font-semibold">{member.name}</p>
                          <p className="font-code-sm text-[10px] text-on-surface-variant">{member.role}</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCallMembers((prev) => [...prev, memberId]);
                          } else {
                            setSelectedCallMembers((prev) => prev.filter((id) => id !== memberId));
                          }
                        }}
                        className="w-4 h-4 rounded text-primary focus:ring-primary"
                      />
                    </label>
                  );
                })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-surface-container">
              <button
                onClick={() => {
                  setGroupCallModal(false);
                  setSelectedCallMembers([]);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-md text-label-md"
              >
                Cancel
              </button>
              <button
                disabled={selectedCallMembers.length === 0}
                onClick={() => {
                  startGroupCall(pendingCallType, selectedCallMembers);
                }}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Call ({selectedCallMembers.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD MEMBER TO GROUP BY @USERNAME (Squad groups only) */}
      {addMemberModal && currentChat?.type === 'group' && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMemberSubmit}
            className="lp-rv-card rounded-3xl max-w-md w-full p-6 border border-[var(--rv-rim)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">person_add</span>
                </div>
                <div>
                  <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                    Add Member to Squad
                  </h3>
                  <p className="text-[11px] text-on-surface-variant font-code-sm">
                    {currentChat.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddMemberModal(false);
                  setMemberSearchQuery('');
                  setSelectedProfileToAdd(null);
                  setMemberSearchResults([]);
                  setAddMemberError('');
                }}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            {addMemberError && (
              <div className="p-2.5 rounded-xl bg-[var(--lp-danger-soft)] border border-[var(--lp-danger)]/30 text-[var(--lp-danger)] text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">error</span>
                <span>{addMemberError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="font-label-md text-xs font-semibold text-on-surface block mb-1">
                  Unique Username or Email *
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-primary">
                    alternate_email
                  </span>
                  <input
                    type="text"
                    required
                    value={memberSearchQuery}
                    onChange={(e) => handleMemberSearchChange(e.target.value)}
                    placeholder="Search by @username or name…"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 font-code-sm"
                  />
                </div>

                {/* Live Search Suggestions Dropdown */}
                {memberSearchResults.length > 0 && !selectedProfileToAdd && (
                  <div className="mt-1.5 max-h-40 overflow-y-auto rounded-xl border border-surface-container-high bg-surface-container-lowest shadow-lg divide-y divide-surface-container-low">
                    {memberSearchResults.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          setSelectedProfileToAdd(prof);
                          setMemberSearchQuery(prof.username || prof.email);
                          setMemberSearchResults([]);
                        }}
                        className="w-full p-2 text-left hover:bg-surface-container-low flex items-center justify-between transition-colors group"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                            {prof.avatar_initials || 'ME'}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-on-surface group-hover:text-primary">
                              {prof.full_name}
                            </p>
                            <p className="text-[10px] text-on-surface-variant font-code-sm">
                              @{prof.username || prof.email} · {prof.role_title}
                            </p>
                          </div>
                        </div>
                        <span className="material-symbols-outlined text-[16px] text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                          check_circle
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Empty Member Search Results */}
                {memberSearchQuery.trim().length > 0 && memberSearchResults.length === 0 && !selectedProfileToAdd && (
                  <div className="mt-1.5 p-3 rounded-xl border border-surface-container bg-surface-container-low text-center text-xs text-on-surface-variant">
                    No matching users found for "{memberSearchQuery.trim()}".
                  </div>
                )}

                {/* Selected Profile Card */}
                {selectedProfileToAdd && (
                  <div className="mt-2 p-2.5 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary text-on-primary font-bold text-xs flex items-center justify-center">
                        {selectedProfileToAdd.avatar_initials || 'ME'}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-on-surface">
                          {selectedProfileToAdd.full_name}
                        </p>
                        <p className="text-[10px] text-primary font-code-sm font-semibold">
                          @{selectedProfileToAdd.username} · {selectedProfileToAdd.role_title}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProfileToAdd(null);
                        setMemberSearchQuery('');
                      }}
                      className="text-on-surface-variant hover:text-red-600 p-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">cancel</span>
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="font-label-md text-xs font-semibold text-on-surface block mb-1">
                  Squad Role & Permissions
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAddMemberRole('member')}
                    className={`p-2.5 rounded-xl border text-left transition-colors duration-150 ${addMemberRole === 'member'
                      ? 'border-2 border-primary bg-primary/5 shadow-2xs'
                      : 'border-surface-container bg-surface-container-low text-on-surface-variant'
                      }`}
                  >
                    <p className="text-xs font-bold text-on-surface">Member</p>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Chat & video calls</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMemberRole('admin')}
                    className={`p-2.5 rounded-xl border text-left transition-colors duration-150 ${addMemberRole === 'admin'
                      ? 'border-2 border-primary bg-primary/5 shadow-2xs'
                      : 'border-surface-container bg-surface-container-low text-on-surface-variant'
                      }`}
                  >
                    <p className="text-xs font-bold text-on-surface">Admin</p>
                    <p className="text-[10px] text-on-surface-variant mt-0.5">Manage squad members</p>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-surface-container">
              <button
                type="button"
                onClick={() => {
                  setAddMemberModal(false);
                  setMemberSearchQuery('');
                  setSelectedProfileToAdd(null);
                  setMemberSearchResults([]);
                  setAddMemberError('');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-surface-container text-on-surface font-label-md text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSearchingUser}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-xs font-semibold shadow-xs hover:bg-primary-container transition-colors flex items-center gap-1.5"
              >
                <span className="whitespace-nowrap flex items-center gap-1.5">
                  {isSearchingUser ? (
                    <>
                      <span className="material-symbols-outlined text-[15px] animate-spin motion-reduce:animate-none">progress_activity</span>
                      <span>Adding…</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[15px]">person_add</span>
                      <span>Add Member</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ARBITRATE ARCHITECTURE */}
      {arbitrateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="lp-rv-card rounded-2xl max-w-xl w-full p-space-lg border border-[var(--rv-rim)] space-y-space-md">
            <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-space-sm">
              <h3 className="font-headline-md text-base text-[var(--lp-ink)] font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[var(--lp-agent)]">gavel</span>
                <span>Consensus Matrix & Architectural Trade-offs</span>
              </h3>
              <button
                onClick={() => setArbitrateModal(false)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)]"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-xs text-[var(--lp-ink)]">
              Architecture arbitration backend is not connected yet.
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--lp-line)]">
              <button
                onClick={() => setArbitrateModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SECURITY & ENCRYPTION */}
      {showSecurityModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="lp-rv-card rounded-2xl max-w-md w-full p-space-lg border border-[var(--rv-rim)] space-y-space-md">
            <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-space-sm">
              <h3 className="font-headline-md text-base text-[var(--lp-ink)] font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[var(--lp-agent)]">verified_user</span>
                <span>Security & Data Privacy</span>
              </h3>
              <button
                onClick={() => setShowSecurityModal(false)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)]"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-[var(--lp-ink)]">
              <div className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] space-y-1">
                <p className="font-semibold text-[var(--lp-agent)]">Transport Encryption</p>
                <p className="text-[var(--lp-muted)] text-[12px]">Client-server connections use HTTPS / WSS via Supabase.</p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 space-y-1">
                <p className="font-semibold text-[var(--lp-warn)]">End-to-End Encryption (E2EE) · Not Connected</p>
                <p className="text-[var(--lp-muted)] text-[12px]">Client-side E2EE key exchange is not implemented yet. Messages are stored server-side in PostgreSQL.</p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] space-y-1">
                <p className="font-semibold text-[var(--lp-agent)]">
                  AI Orchestration Service · {(() => {
                    const h = store.getSystemHealth ? store.getSystemHealth() : null;
                    if (h?.orchestratorStatus === 'online') return 'Online';
                    if (h?.orchestratorStatus === 'unavailable') return 'Unavailable';
                    return 'Checking…';
                  })()}
                </p>
                <p className="text-[var(--lp-muted)] text-[12px]">
                  {(() => {
                    const h = store.getSystemHealth ? store.getSystemHealth() : null;
                    if (h?.orchestratorStatus === 'online') return 'Server-side AI orchestration pipeline is active with autonomous agent deliberation.';
                    if (h?.orchestratorStatus === 'unavailable') return 'AI agent orchestration backend is currently unreachable.';
                    return 'Checking AI orchestration backend connectivity…';
                  })()}
                </p>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                onClick={() => setShowSecurityModal(false)}
                className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] text-xs font-semibold shadow-xs hover:bg-[var(--lp-agent-2)] transition-colors duration-150"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SQUAD GOVERNANCE & POLICIES (Squad groups only) */}
      {showGovernanceModal && currentChat?.type === 'group' && (
        <SquadGovernanceModal
          chat={currentChat}
          onClose={() => setShowGovernanceModal(false)}
        />
      )}

      {/* MODAL: CREATE NEW SQUAD (BECOME OWNER) */}
      {showCreateSquadModal && (
        <CreateSquadModal
          isOpen={showCreateSquadModal}
          onClose={() => setShowCreateSquadModal(false)}
          onSquadCreated={(newId) => {
            setSelectedChat(newId);
            showToastFeedback('Squad created successfully! You are the Owner.');
          }}
        />
      )}

      {/* MODAL: START PERSONAL / DIRECT CHAT */}
      {showDirectChatModal && (
        <StartDirectChatModal
          currentUser={currentUser}
          onClose={() => setShowDirectChatModal(false)}
          onSelectChat={(chatId) => {
            setSelectedChat(chatId);
            showToastFeedback('Personal chat ready!');
          }}
        />
      )}

      {/* CHAT CONTEXT / DROPDOWN MENU */}
      {contextMenuState && (
        <ChatContextMenu
          chat={contextMenuState.chat}
          position={contextMenuState.position}
          onClose={() => setContextMenuState(null)}
          onAction={handleChatMenuAction}
        />
      )}

      {/* MESSAGE CONTEXT / DROPDOWN MENU */}
      {messageContextMenuState && (
        <MessageContextMenu
          message={messageContextMenuState.message}
          position={messageContextMenuState.position}
          onClose={() => setMessageContextMenuState(null)}
          onAction={handleMessageAction}
        />
      )}

      {/* MODAL: MESSAGE INFO */}
      {messageInfoModal && (
        <MessageInfoModal
          message={messages.find((m) => m.id === messageInfoModal.id) || messageInfoModal}
          currentChat={currentChat}
          currentUser={currentUser}
          onClose={() => setMessageInfoModal(null)}
        />
      )}

      {/* MODAL: FORWARD MESSAGE */}
      {forwardModal && (
        <ForwardMessageModal
          message={forwardModal}
          allChats={chatsMap}
          currentChatId={selectedChat}
          onForward={handleForwardMessage}
          onClose={() => setForwardModal(null)}
        />
      )}

      {/* MODAL: ASK SYNAPSE AI */}
      {askAiModal && (
        <AskAiModal
          message={askAiModal}
          onClose={() => setAskAiModal(null)}
          onInsertMention={(text) => {
            setMessageInput(text);
            setAskAiModal(null);
            setTimeout(() => messageInputRef.current?.focus(), 60);
          }}
          onSendPrompt={(text) => {
            setAskAiModal(null);
            handleSendMessage(null, text, {
              id: askAiModal.id,
              sender: askAiModal.sender,
              text: askAiModal.text
            });
          }}
        />
      )}

      {/* DELETE MESSAGE MODAL */}
      {deleteMessageModalState && (
        <DeleteMessageModal
          isOpen={Boolean(deleteMessageModalState)}
          message={deleteMessageModalState}
          currentUser={currentUser}
          isAdminOrOwner={isAdminOrOwner}
          onDeleteForMe={handleDeleteForMe}
          onDeleteForEveryone={handleDeleteForEveryone}
          onClose={() => setDeleteMessageModalState(null)}
        />
      )}

      {/* TOAST NOTIFICATION FEEDBACK */}
      {showToast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-2xl border text-xs font-medium flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-150 ${toastVariant === 'error'
            ? 'bg-error-container text-on-error-container border-error/30'
            : 'bg-primary text-on-primary border-primary-container'
            }`}
        >
          <span className="material-symbols-outlined text-[17px]">
            {toastVariant === 'error' ? 'error' : 'check_circle'}
          </span>
          <span>{toastMessage}</span>
          {toastVariant === 'error' && toastRetryAction && (
            <button
              type="button"
              onClick={() => {
                const retry = toastRetryAction;
                dismissToast();
                retry();
              }}
              className="px-2.5 py-1 rounded-lg bg-error text-white font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Retry
            </button>
          )}
          {toastVariant === 'error' && (
            <button
              type="button"
              onClick={dismissToast}
              className="text-on-error-container/70 hover:text-on-error-container flex items-center cursor-pointer"
              aria-label="Dismiss notification"
            >
              <span className="material-symbols-outlined text-[15px]">close</span>
            </button>
          )}
        </div>
      )}

      {/* ACCESSIBLE IN-APP CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        isDanger={confirmDialog.isDanger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

    </div>
  );
}
