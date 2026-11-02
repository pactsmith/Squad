import { useState } from 'react';
import { useChatStore } from '../data/chatStore';

export default function TasksWorkspace() {
  const store = useChatStore();
  const activeUser = store.getActiveUser();
  const chatsMap = store.getChats(activeUser?.id);
  const currentChat = Object.values(chatsMap)[0] || null;
  const userRole = currentChat?.id ? store.getUserRole(currentChat.id, activeUser?.id) : 'owner';
  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';
  const isAdminOrOwner = isOwner || isAdmin;
  const requireAdminApproval = currentChat?.governance?.requireAdminApprovalForTasks ?? true;

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAgent, setNewTaskAgent] = useState('Tech Lead Agent');
  const [newTaskCategory, setNewTaskCategory] = useState('code');

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // Persistent tasks store (ZERO dummy data)
  const [tasks, setTasks] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      localStorage.removeItem('synapse_tasks');
      localStorage.removeItem('synapse_tasks_default');
      localStorage.removeItem('synapse_tasks_v2');
      const saved = localStorage.getItem('synapse_tasks_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        const cleaned = (parsed || []).filter(
          (t) => t && t.id &&
            !['task-100', 'task-101', 'task-102', 'task-103', 'task-104', 'task-105'].includes(t.id) &&
            !t.title?.toLowerCase().includes('suchin') &&
            !t.title?.toLowerCase().includes('webrtc') &&
            !t.title?.toLowerCase().includes('timescaledb') &&
            !t.title?.toLowerCase().includes('regression') &&
            !t.title?.toLowerCase().includes('zero-retention') &&
            !t.title?.toLowerCase().includes('auto-prune')
        );
        localStorage.setItem('synapse_tasks_v2', JSON.stringify(cleaned));
        return cleaned;
      }
    } catch (e) {
      console.warn('Could not read tasks from localStorage:', e);
    }
    return [];
  });

  const updateTasks = (newTasksOrUpdater) => {
    setTasks((prev) => {
      const next = typeof newTasksOrUpdater === 'function' ? newTasksOrUpdater(prev) : newTasksOrUpdater;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('synapse_tasks_v2', JSON.stringify(next));
        } catch (e) {
          console.warn('Could not persist tasks:', e);
        }
      }
      return next;
    });
  };

  const handleApprove = (taskId) => {
    if (requireAdminApproval && !isAdminOrOwner) {
      triggerToast('Restricted: Only Squad Admins or Owner can approve & execute tasks.');
      return;
    }
    updateTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'completed', completedAt: 'Just now' } : t));
    triggerToast(`Task ${taskId} approved & executed on GitHub!`);
    if (selectedTask?.id === taskId) setSelectedTask(null);
  };

  const handleReject = (taskId) => {
    if (requireAdminApproval && !isAdminOrOwner) {
      triggerToast('Restricted: Only Squad Admins or Owner can reject tasks.');
      return;
    }
    updateTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'rejected' } : t));
    triggerToast(`Task ${taskId} rejected by engineer.`);
    if (selectedTask?.id === taskId) setSelectedTask(null);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask = {
      id: `task-${Date.now().toString().slice(-3)}`,
      title: newTaskTitle.trim(),
      description: 'Newly assigned engineering task dispatched to autonomous agent fleet.',
      agent: newTaskAgent,
      agentIcon: newTaskAgent.includes('Tech') ? 'terminal' : newTaskAgent.includes('QA') ? 'flaky' : 'schema',
      category: newTaskCategory,
      priority: 'high',
      status: 'pending',
      actionType: 'Agent Action Proposal',
      createdAt: 'Just now'
    };

    updateTasks(prev => [newTask, ...prev]);
    setNewTaskTitle('');
    setShowNewTaskModal(false);
    triggerToast('New task dispatched to AI agent pool!');
  };

  const filteredTasks = tasks.filter(task => {
    if (activeTab === 'pending' && task.status !== 'pending') return false;
    if (activeTab === 'in_progress' && task.status !== 'in_progress') return false;
    if (activeTab === 'completed' && task.status !== 'completed') return false;
    if (activeTab === 'code' && task.category !== 'code') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return task.title.toLowerCase().includes(q) || task.agent.toLowerCase().includes(q) || task.description.toLowerCase().includes(q);
    }
    return true;
  });

  const columns = [
    { id: 'pending', title: 'Pending Sign-Off', subtitle: 'Safety Gate Approval Required', icon: 'pending_actions', color: 'border-amber-400/50 bg-amber-500/5' },
    { id: 'in_progress', title: 'In Progress', subtitle: 'AI Agents Working', icon: 'sync', color: 'border-primary/40 bg-primary/5' },
    { id: 'completed', title: 'Executed & Merged', subtitle: 'Production Applied', icon: 'check_circle', color: 'border-emerald-500/40 bg-emerald-500/5' },
    { id: 'rejected', title: 'Rejected', subtitle: 'Declined by Engineer', icon: 'cancel', color: 'border-rose-400/40 bg-rose-500/5' }
  ];

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      {/* 1. TOP HEADER & METRICS BAR */}
      <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-semibold tracking-tight">
              Tasks & Approvals
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[11px] font-semibold">
              Human Sign-Off Gate
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Review agent action proposals, approve code pull requests, and orchestrate sprint tasks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Active User RBAC Badge */}
          <div className="flex items-center mr-1">
            {isOwner ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200/80 shadow-2xs flex items-center gap-1 select-none">
                <span className="material-symbols-outlined text-[14px] text-amber-700">crown</span>
                <span>Squad Owner</span>
              </span>
            ) : isAdmin ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-200/80 shadow-2xs flex items-center gap-1 select-none">
                <span className="material-symbols-outlined text-[14px] text-indigo-700">shield_person</span>
                <span>Squad Admin</span>
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-container text-on-surface-variant border border-surface-container-high shadow-2xs flex items-center gap-1 select-none">
                <span className="material-symbols-outlined text-[14px]">person</span>
                <span>Member</span>
              </span>
            )}
          </div>

          {showToast && (
            <span className="px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[11px] font-bold flex items-center gap-1 animate-pulse">
              <span className="material-symbols-outlined text-[14px]">check</span>
              {toastMessage}
            </span>
          )}
          <button
            onClick={() => setShowNewTaskModal(true)}
            className="px-3.5 py-1.5 rounded-xl glass-icon-btn-active text-white font-label-md text-label-md shadow-xs flex items-center gap-1.5 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
            <span>New Task</span>
          </button>
        </div>
      </header>

      {/* 2. FILTER & SEARCH TOOLBAR */}
      <div className="bg-surface-container-lowest/80 px-4 sm:px-space-md py-2 border-b border-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-2.5 flex-shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Tasks', count: tasks.length },
            { id: 'pending', label: 'Pending Sign-Off', count: tasks.filter(t => t.status === 'pending').length },
            { id: 'in_progress', label: 'In Progress', count: tasks.filter(t => t.status === 'in_progress').length },
            { id: 'completed', label: 'Completed', count: tasks.filter(t => t.status === 'completed').length },
            { id: 'code', label: 'Code PRs', count: tasks.filter(t => t.category === 'code').length }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'glass-icon-btn-active font-medium shadow-xs'
                  : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-code-sm ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-surface-container-highest text-on-surface-variant'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass-icon-btn focus-within:border-primary/40 transition-all w-full md:w-72">
          <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, agents, PRs..."
            className="w-full bg-transparent border-0 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
        </div>
      </div>

      {/* 3. ZERO TASKS CLEAN OPTIONS SCREEN VS KANBAN BOARD LANES */}
      {tasks.length === 0 ? (
        <div className="flex-1 h-full overflow-y-auto flex flex-col items-center justify-center p-6 text-center select-none bg-surface">
          <div className="max-w-2xl w-full bg-surface-container-lowest/90 backdrop-blur-xl p-8 rounded-3xl border border-surface-container-high shadow-xl space-y-6">
            <div className="w-16 h-16 rounded-3xl glass-icon-badge text-primary flex items-center justify-center mx-auto shadow-md">
              <span className="material-symbols-outlined text-[36px]">task_alt</span>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-on-surface font-headline-md tracking-tight">
                Tasks & Approvals
              </h2>
              <p className="text-xs text-on-surface-variant mt-2 max-w-md mx-auto leading-relaxed">
                No tasks or agent proposals are currently pending. Select an option below to dispatch engineering tasks to the agent fleet, review pull requests, or schedule migrations.
              </p>
            </div>

            {/* THE OPTIONS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left pt-2">
              {/* Option 1: Create New Task */}
              <div
                onClick={() => setShowNewTaskModal(true)}
                className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high hover:border-primary/40 cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl glass-icon-badge text-indigo-600 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">add_task</span>
                  </div>
                  <span className="text-primary font-semibold text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    Create →
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-on-surface">Create New Task</h4>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                    Assign an engineering requirement to autonomous specialist agents.
                  </p>
                </div>
              </div>

              {/* Option 2: Dispatch from Chat */}
              <div
                onClick={() => {
                  triggerToast('Chat messages can propose tasks automatically via AI agents.');
                }}
                className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high hover:border-primary/40 cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl glass-icon-badge text-emerald-600 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                  </div>
                  <span className="text-primary font-semibold text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    Active
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-on-surface">Autonomous AI Dispatch</h4>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                    Agents in your squad chat stream propose pull requests and tasks here for human sign-off.
                  </p>
                </div>
              </div>

              {/* Option 3: Code PR Review */}
              <div
                onClick={() => {
                  setNewTaskCategory('code');
                  setNewTaskAgent('Tech Lead Agent');
                  setShowNewTaskModal(true);
                }}
                className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high hover:border-primary/40 cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl glass-icon-badge text-amber-600 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">merge</span>
                  </div>
                  <span className="text-primary font-semibold text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    Review →
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-on-surface">Code Pull Request Review</h4>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                    Submit a code patch or refactor for multi-agent peer review and regression verification.
                  </p>
                </div>
              </div>

              {/* Option 4: Database & Schema Migration */}
              <div
                onClick={() => {
                  setNewTaskCategory('database');
                  setNewTaskAgent('Data Architect Agent');
                  setShowNewTaskModal(true);
                }}
                className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high hover:border-primary/40 cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl glass-icon-badge text-purple-600 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">schema</span>
                  </div>
                  <span className="text-primary font-semibold text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    Plan →
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-on-surface">Database & Schema Migration</h4>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                    Schedule TimescaleDB partitioning or Supabase schema migrations with safety check.
                  </p>
                </div>
              </div>
            </div>

            {/* Centered CTA */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowNewTaskModal(true)}
                className="px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold shadow-md hover:bg-primary/95 transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Create First Task</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-space-md bg-surface">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-space-md h-full min-w-[1000px]">
          {columns.map((col) => {
            const colTasks = filteredTasks.filter(t => t.status === col.id);

            return (
              <div key={col.id} className="flex flex-col h-full bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-xs overflow-hidden">
                {/* Column Header */}
                <div className={`p-space-sm border-b border-surface-container-low flex items-center justify-between ${col.color}`}>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center text-on-surface">
                      <span className="material-symbols-outlined text-[19px]">{col.icon}</span>
                    </div>
                    <div>
                      <h3 className="font-headline-sm text-body-sm text-on-surface font-semibold">{col.title}</h3>
                      <p className="font-code-sm text-[10px] text-on-surface-variant">{col.subtitle}</p>
                    </div>
                  </div>
                  <span className="w-5 h-5 rounded-full bg-surface-container flex items-center justify-center font-code-sm text-[11px] font-bold text-on-surface">
                    {colTasks.length}
                  </span>
                </div>

                {/* Column Cards List */}
                <div className="flex-1 overflow-y-auto p-space-xs space-y-space-xs">
                  {colTasks.filter(Boolean).map((task) => (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTask(task)}
                      className="p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high/50 cursor-pointer transition-all space-y-2 group shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded font-code-sm text-[10px] uppercase font-bold ${
                          task.priority === 'urgent' ? 'bg-rose-500/10 text-rose-600' :
                          task.priority === 'high' ? 'bg-amber-500/10 text-amber-600' : 'bg-surface-container-highest text-on-surface-variant'
                        }`}>
                          {task.priority}
                        </span>
                        <span className="font-code-sm text-[10px] text-on-surface-variant">{task.createdAt}</span>
                      </div>

                      <h4 className="font-headline-sm text-body-sm text-on-surface font-semibold group-hover:text-primary transition-colors leading-snug">
                        {task.title}
                      </h4>

                      <p className="font-body-sm text-[11px] text-on-surface-variant line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>

                      <div className="flex items-center justify-between pt-1 border-t border-surface-container/60">
                        <div className="flex items-center gap-1.5 text-on-surface font-code-sm text-[11px]">
                          <div className="w-6 h-6 rounded-lg glass-icon-badge flex items-center justify-center text-primary">
                            <span className="material-symbols-outlined text-[15px]">{task.agentIcon}</span>
                          </div>
                          <span className="truncate max-w-[130px]">{task.agent}</span>
                        </div>
                        <span className="px-1.5 py-0.2 rounded bg-surface-container-highest font-code-sm text-[10px] text-on-surface-variant">
                          {task.actionType}
                        </span>
                      </div>

                      {/* Interactive Sign-Off Action Buttons for Pending */}
                      {task.status === 'pending' && (
                        <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                          {!isAdminOrOwner && requireAdminApproval ? (
                            <div className="w-full text-center py-1 px-2 rounded-lg bg-surface-container font-code-sm text-[10px] text-on-surface-variant flex items-center justify-center gap-1">
                              <span className="material-symbols-outlined text-[13px] text-amber-500">lock</span>
                              <span>Pending Admin Review</span>
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => handleReject(task.id)}
                                className="flex-1 py-1 px-2 rounded-lg glass-icon-btn text-on-surface-variant hover:text-on-surface font-label-sm text-[11px] transition-all"
                              >
                                Reject
                              </button>
                              <button
                                onClick={() => handleApprove(task.id)}
                                className="flex-1 py-1 px-2 rounded-lg glass-icon-btn-active text-white font-label-sm text-[11px] shadow-xs flex items-center justify-center gap-1 transition-all"
                              >
                                <span className="material-symbols-outlined text-[14px]">check</span>
                                <span>Approve</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      {/* Progress bar for in-progress */}
                      {task.status === 'in_progress' && task.progress && (
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between font-code-sm text-[10px] text-on-surface-variant">
                            <span>Executing Spec</span>
                            <span>{task.progress}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${task.progress}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {colTasks.length === 0 && (
                    <div className="h-28 flex flex-col items-center justify-center text-center p-3 text-on-surface-variant/60 border border-dashed border-surface-container-high rounded-xl">
                      <span className="material-symbols-outlined text-[24px]">inbox</span>
                      <p className="font-body-sm text-xs mt-1">No tasks in this lane</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      )}

      {/* 4. TASK DETAIL MODAL */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelectedTask(null)}>
          <div className="bg-surface-container-lowest rounded-2xl border border-surface-container-high p-space-md w-full max-w-lg space-y-space-md shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-code-sm text-[11px] text-primary font-bold uppercase">{selectedTask.id} · {selectedTask.actionType}</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold mt-0.5">{selectedTask.title}</h3>
              </div>
              <button onClick={() => setSelectedTask(null)} className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <p className="font-body-md text-body-sm text-on-surface-variant">{selectedTask.description}</p>

            {/* Code / Payload Diff Viewer if available */}
            {selectedTask.payload && (
              <div className="space-y-1">
                <span className="font-code-sm text-[11px] text-on-surface font-semibold">Action Payload / Diff Preview:</span>
                <pre className="p-3 rounded-xl bg-surface-container-low font-code-sm text-[11px] text-on-surface overflow-x-auto border border-surface-container-high">
                  {selectedTask.payload}
                </pre>
              </div>
            )}

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-surface-container-high">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">{selectedTask.agentIcon}</span>
                </div>
                <div>
                  <p className="font-headline-sm text-label-md text-on-surface font-semibold">{selectedTask.agent}</p>
                  <p className="font-code-sm text-[10px] text-on-surface-variant">Autonomous Specialist Node</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded font-code-sm text-[10px] bg-surface-container text-on-surface-variant font-bold uppercase">
                {selectedTask.status}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-low">
              {selectedTask.status === 'pending' ? (
                !isAdminOrOwner && requireAdminApproval ? (
                  <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20">
                      <span className="material-symbols-outlined text-[16px]">lock</span>
                      <span>Requires Squad Admin or Owner Authorization</span>
                    </div>
                    <button onClick={() => setSelectedTask(null)} className="px-4 py-1.5 rounded-xl glass-icon-btn text-on-surface font-label-md text-label-md">
                      Close
                    </button>
                  </div>
                ) : (
                  <>
                    <button onClick={() => handleReject(selectedTask.id)} className="px-3.5 py-1.5 rounded-xl glass-icon-btn text-on-surface font-label-md text-label-md">
                      Reject Action
                    </button>
                    <button onClick={() => handleApprove(selectedTask.id)} className="px-4 py-1.5 rounded-xl glass-icon-btn-active text-white font-label-md text-label-md shadow-xs">
                      Approve & Execute on GitHub
                    </button>
                  </>
                )
              ) : (
                <button onClick={() => setSelectedTask(null)} className="px-4 py-1.5 rounded-xl glass-icon-btn text-on-surface font-label-md text-label-md">
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. CREATE TASK MODAL */}
      {showNewTaskModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowNewTaskModal(false)}>
          <form onSubmit={handleCreateTask} className="bg-surface-container-lowest rounded-2xl border border-surface-container-high p-space-md w-full max-w-md space-y-space-md shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Dispatch New Task</h3>
              <button type="button" onClick={() => setShowNewTaskModal(false)} className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-space-xs">
              <label className="font-label-md text-label-md text-on-surface font-semibold block">Task Title</label>
              <input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="e.g. Optimize WebRTC jitter buffer for mobile clients"
                className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none"
                required
              />
            </div>

            <div className="space-y-space-xs">
              <label className="font-label-md text-label-md text-on-surface font-semibold block">Assign Autonomous Agent</label>
              <select
                value={newTaskAgent}
                onChange={(e) => setNewTaskAgent(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none"
              >
                <option>Tech Lead Agent</option>
                <option>QA Verification Agent</option>
                <option>Data Architect Agent</option>
                <option>System Sentinel</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-low">
              <button type="button" onClick={() => setShowNewTaskModal(false)} className="px-3 py-1.5 rounded-xl glass-icon-btn text-on-surface font-label-md text-label-md">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-xl glass-icon-btn-active text-white font-label-md text-label-md shadow-xs">
                Dispatch Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
