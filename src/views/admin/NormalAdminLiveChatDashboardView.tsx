import React, { useState } from 'react';

interface NormalAdminLiveChatDashboardViewProps {
  onBack?: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'admin';
  text: string;
  time: string;
}

export const NormalAdminLiveChatDashboardView: React.FC<NormalAdminLiveChatDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAvailable, setIsAvailable] = useState(true);
  const [activeTicketId, setActiveTicketId] = useState('1');
  const [inputMessage, setInputMessage] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'user',
      text: "Hello, I'm having trouble downloading my 'Tizita Classics' playlist for offline listening. I have the Gold subscription but it says 'License Error'.",
      time: '14:22',
    },
    {
      id: 'm2',
      sender: 'admin',
      text: "Hi Selamawit! I'm sorry to hear that. Let me check your device registration status. One moment please.",
      time: '14:23',
    },
    {
      id: 'm3',
      sender: 'user',
      text: "Okay thank you. I'm on my way to a flight and really wanted to have these songs ready.",
      time: '14:24',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'admin',
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsg]);
    if (!textToSend) setInputMessage('');
    showToast('Message transmitted to user.');
  };

  const handleCannedResponse = (text: string) => {
    handleSendMessage(text);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#0e0e0e] text-[#e5e2e1] flex flex-col p-4 overflow-hidden font-sans antialiased selection:bg-[#00daf6] selection:text-[#00363e]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/40 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Top Utility Bar / Admin Identity & Back Button */}
      <div className="flex justify-between items-center mb-4 shrink-0">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Back to Dashboard</span>
            </button>
          )}

          <h1 className="font-bold text-lg md:text-xl text-[#00daf6] tracking-tight">
            ZEMA ADMIN CENTER
          </h1>
          <div className="h-6 w-px bg-[#3b494c]/40 hidden md:block"></div>
          <div
            onClick={() => {
              setIsAvailable(!isAvailable);
              showToast(isAvailable ? 'Status updated to Busy' : 'Status updated to Available');
            }}
            className={`flex items-center gap-2 bg-[#201f1f] px-3 py-1 rounded-full border cursor-pointer transition-all active:scale-95 ${
              isAvailable ? 'border-[#3b494c]/40' : 'border-[#ffb4ab]/40'
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                isAvailable
                  ? 'bg-[#00daf6] shadow-[0_0_8px_#00daf6]'
                  : 'bg-[#ffb4ab] shadow-[0_0_8px_#ffb4ab]'
              }`}
            ></div>
            <span className="font-mono text-[11px] font-bold uppercase text-[#e5e2e1]">
              Status: {isAvailable ? 'Available' : 'Busy'}
            </span>
            <span className="material-symbols-outlined text-[16px] text-[#bac9cd]">expand_more</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* System Health Mini Widget */}
          <div className="hidden lg:flex items-center gap-4 bg-[#201f1f]/60 backdrop-blur-xl px-4 py-2 rounded-xl border border-[#00daf6]/20 font-mono text-xs">
            <div className="flex flex-col">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Latency</span>
              <span className="text-[#00daf6] font-bold">24ms</span>
            </div>
            <div className="w-px h-7 bg-[#3b494c]/40"></div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Stream Load</span>
              <span className="text-[#00daf6] font-bold">42%</span>
            </div>
            <div className="w-px h-7 bg-[#3b494c]/40"></div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Uptime</span>
              <span className="text-[#FFD700] font-bold">99.9%</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span
              onClick={() => showToast('No new system alerts')}
              className="material-symbols-outlined text-[#bac9cd] hover:text-[#00daf6] cursor-pointer transition-colors"
            >
              notifications
            </span>
            <div className="w-10 h-10 rounded-full border-2 border-[#00daf6] p-0.5 overflow-hidden">
              <img
                className="w-full h-full rounded-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuD6Ef3jmVCasmqDPXFkO4UGS_hefFGXlZJH-oNO7GkyBGVQDv675yb8PZJIlq5-CGK4AwWqVEU1DGMZTvsO8DstM3JqYux2jiojMy_3jX2yM3YUn48ptheJsjAVGqi7iF2tDVlKAS_P70sEpq5Qzu50btOimkZJyvHqkmcc6_IDhqwO7ac7PS4R_x7Cv_UeBqMESKWoG5MLlKYrKwpug1sMxWm7ZxYvT-PRDn7qbkqw8zkxHjh_kikCpv1PhCnaBKcYvllx_99v4aw"
                alt="Zema Admin Avatar"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* Area 1: Support Requests Queue (Left Column) */}
        <div className="w-full md:w-80 lg:w-96 flex flex-col gap-4 overflow-hidden shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00daf6]">assignment_late</span>
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#e5e2e1]">
                Queue: Requests
              </h2>
            </div>
            <span className="bg-[#00daf6]/10 text-[#00daf6] font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-[#00daf6]/20">
              14 ACTIVE
            </span>
          </div>

          {/* Scrollable Queue Container */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-3 custom-scrollbar">
            {/* Ticket 1: Urgent */}
            <div
              onClick={() => {
                setActiveTicketId('1');
                showToast('Switched to ticket #TK-8842');
              }}
              className={`p-4 rounded-xl border-l-4 transition-all cursor-pointer bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 ${
                activeTicketId === '1'
                  ? 'border-l-[#ffb4ab] border-[#00daf6]/40 shadow-[0_0_15px_rgba(0,218,246,0.15)]'
                  : 'border-l-[#ffb4ab] hover:border-[#00daf6]/30'
              }`}
            >
              <div className="flex justify-between mb-2">
                <span className="font-mono text-[10px] font-bold text-[#ffb4ab] uppercase flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px]">priority_high</span>
                  Urgent
                </span>
                <span className="font-mono text-[10px] text-[#bac9cd]">2m ago</span>
              </div>
              <h3 className="font-bold text-sm text-[#e5e2e1] mb-1">
                Payment failure: Tizita Gold Tier
              </h3>
              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-3">
                User encountered error 500 when attempting to upgrade. Transaction ID: 0x293...83
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#2a2a2a] flex items-center justify-center border border-[#3b494c]/30">
                  <span className="material-symbols-outlined text-[14px]">person</span>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#e5e2e1]">Dawit M.</span>
              </div>
            </div>

            {/* Ticket 2: Normal */}
            <div
              onClick={() => {
                setActiveTicketId('2');
                showToast('Switched to ticket #TK-8839');
              }}
              className={`p-4 rounded-xl border-l-4 transition-all cursor-pointer bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 ${
                activeTicketId === '2'
                  ? 'border-l-[#00daf6] border-[#00daf6]/40 shadow-[0_0_15px_rgba(0,218,246,0.15)]'
                  : 'border-l-[#00daf6] hover:border-[#00daf6]/30'
              }`}
            >
              <div className="flex justify-between mb-2">
                <span className="font-mono text-[10px] font-bold text-[#00daf6] uppercase flex items-center gap-1">
                  Normal
                </span>
                <span className="font-mono text-[10px] text-[#bac9cd]">15m ago</span>
              </div>
              <h3 className="font-bold text-sm text-[#e5e2e1] mb-1">Artist Profile Verification</h3>
              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-3">
                New verification request from 'Abinet Agonafir' official manager account.
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#2a2a2a] flex items-center justify-center border border-[#3b494c]/30">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#e5e2e1]">Admin Bot #4</span>
              </div>
            </div>

            {/* Ticket 3: Low */}
            <div
              onClick={() => {
                setActiveTicketId('3');
                showToast('Switched to ticket #TK-8810');
              }}
              className={`p-4 rounded-xl border-l-4 transition-all cursor-pointer bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 opacity-70 hover:opacity-100 ${
                activeTicketId === '3' ? 'border-l-[#bac9cd] border-[#00daf6]/40' : 'border-l-[#bac9cd]'
              }`}
            >
              <div className="flex justify-between mb-2">
                <span className="font-mono text-[10px] font-bold text-[#bac9cd] uppercase">
                  Low Priority
                </span>
                <span className="font-mono text-[10px] text-[#bac9cd]">1h ago</span>
              </div>
              <h3 className="font-bold text-sm text-[#e5e2e1] mb-1">
                Feature Suggestion: Playlists
              </h3>
              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-3">
                Listener wants a 'Data Saver' mode toggle specifically for mobile roaming.
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#2a2a2a] flex items-center justify-center border border-[#3b494c]/30">
                  <span className="material-symbols-outlined text-[14px]">chat_bubble_outline</span>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#e5e2e1]">Anonymous Listener</span>
              </div>
            </div>

            {/* Ticket 4: Error Log */}
            <div
              onClick={() => {
                setActiveTicketId('4');
                showToast('Switched to System Error ERR_902');
              }}
              className="p-4 rounded-xl border-l-4 border-l-[#ffb4ab] bg-[#93000a]/10 backdrop-blur-xl border border-[#ffb4ab]/20 transition-all cursor-pointer"
            >
              <div className="flex justify-between mb-2">
                <span className="font-mono text-[10px] font-bold text-[#ffb4ab] uppercase">
                  System Error
                </span>
                <span className="font-mono text-[10px] text-[#ffb4ab]/70 font-bold">ID: ERR_902</span>
              </div>
              <h3 className="font-bold font-mono text-[13px] text-[#e5e2e1] mb-1">
                CDN_EDGE_REJECTED_CACHE_003
              </h3>
              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-3">
                Critical cache miss in Addis Ababa hub node. Auto-failover triggered to Nairobi.
              </p>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#ffb4ab] text-[16px]">dns</span>
                <span className="font-mono text-[10px] font-bold text-[#ffb4ab]">Node: AA_HUB_01</span>
              </div>
            </div>
          </div>
        </div>

        {/* Area 2: Live Chat Command Center (Middle + Right) */}
        <div className="flex-1 flex gap-4 overflow-hidden">
          {/* Active Chat Window */}
          <div className="flex-1 flex flex-col glass-panel rounded-2xl border border-[#3b494c]/30 overflow-hidden bg-[#1c1b1b]/50 relative">
            {/* Chat Header */}
            <div className="p-4 border-b border-[#3b494c]/30 flex justify-between items-center bg-[#1c1b1b]">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    className="w-10 h-10 rounded-full border border-[#00daf6] object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsBihZLFecyS6bE8XJYi0X86z0bCuiacr5987UEI-54ui9EMiXWFsOTx1DJzfrKfCCh9Ktt4W8_p-BSSuAc9I4bCGxr3VzZl6cpLH3gFS18YO8a2FLtRCptVQ786wXshQE8s-JdrbUkeWI23esUC6JwFTBGHaks_4eUlsFW8xXDUhk5jJkF8J--xGRCpK8aD5k3hikVnmngCoq8VZMguo89LZT0leuqiFvW-b4f1PjWqXycQptFaQamOv4qTlgt8o3iMtBKLLH7Uk"
                    alt="Selamawit T. Avatar"
                  />
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#00daf6] rounded-full border-2 border-[#131313]"></div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#e5e2e1]">Selamawit T.</span>
                    <span className="bg-[#FFD700]/20 text-[#FFD700] font-mono text-[10px] font-bold px-1.5 py-0.5 rounded">
                      GOLD TIER
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[#00daf6] font-bold">Live Typing...</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Initiating voice assistance call...')}
                  className="p-2 hover:bg-[#353534] rounded-full transition-colors text-[#bac9cd] hover:text-[#e5e2e1] cursor-pointer"
                >
                  <span className="material-symbols-outlined">call</span>
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Opened session options menu')}
                  className="p-2 hover:bg-[#353534] rounded-full transition-colors text-[#bac9cd] hover:text-[#e5e2e1] cursor-pointer"
                >
                  <span className="material-symbols-outlined">more_vert</span>
                </button>
              </div>
            </div>

            {/* Chat History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-[#131313]/60">
              {/* Date Separator */}
              <div className="flex justify-center">
                <span className="font-mono text-[10px] font-bold text-[#bac9cd] bg-[#201f1f] px-3 py-1 rounded-full border border-[#3b494c]/30">
                  Today, 14:22
                </span>
              </div>

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col max-w-[80%] ${
                    m.sender === 'admin' ? 'items-end self-end ml-auto' : 'items-start'
                  }`}
                >
                  <div
                    className={`p-3 rounded-2xl text-sm leading-relaxed ${
                      m.sender === 'admin'
                        ? 'bg-[#00daf6] text-[#00363e] rounded-tr-none font-medium shadow-[0_4px_12px_rgba(0,218,246,0.2)]'
                        : 'bg-[#2a2a2a] text-[#e5e2e1] rounded-tl-none border border-[#3b494c]/30'
                    }`}
                  >
                    <p>{m.text}</p>
                  </div>
                  <span className="font-mono text-[10px] text-[#bac9cd] mt-1 px-1">{m.time}</span>
                </div>
              ))}

              {/* Typing Indicator */}
              <div className="flex gap-1 ml-2 opacity-60 items-center pt-2">
                <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-1.5 h-1.5 bg-[#00daf6] rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
            </div>

            {/* Message Input Area */}
            <div className="p-4 bg-[#1c1b1b] border-t border-[#3b494c]/30">
              <div className="flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => handleCannedResponse('Checking subscription entitlement status...')}
                  className="px-3 py-1 bg-[#2a2a2a] hover:bg-[#00daf6]/10 hover:border-[#00daf6]/40 border border-[#3b494c]/40 rounded-full font-mono text-[10px] font-bold text-[#e5e2e1] transition-all cursor-pointer"
                >
                  CHECK_SUB_STATUS
                </button>
                <button
                  type="button"
                  onClick={() => handleCannedResponse('Refreshing offline DRM license token...')}
                  className="px-3 py-1 bg-[#2a2a2a] hover:bg-[#00daf6]/10 hover:border-[#00daf6]/40 border border-[#3b494c]/40 rounded-full font-mono text-[10px] font-bold text-[#e5e2e1] transition-all cursor-pointer"
                >
                  REFRESH_LICENSE
                </button>
                <button
                  type="button"
                  onClick={() => handleCannedResponse('Issuing complimentary month refund code...')}
                  className="px-3 py-1 bg-[#2a2a2a] hover:bg-[#00daf6]/10 hover:border-[#00daf6]/40 border border-[#3b494c]/40 rounded-full font-mono text-[10px] font-bold text-[#e5e2e1] transition-all cursor-pointer"
                >
                  REFUND_OFFER
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="relative flex items-center"
              >
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Type a resolution..."
                  className="w-full bg-[#201f1f] border border-[#3b494c]/40 focus:border-[#00daf6] focus:outline-none rounded-full py-3 pl-5 pr-24 text-sm text-[#e5e2e1] placeholder:text-[#bac9cd]"
                />
                <div className="absolute right-2 flex gap-1 items-center">
                  <button
                    type="button"
                    onClick={() => showToast('File attachment manager opened')}
                    className="p-1.5 text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">attach_file</span>
                  </button>
                  <button
                    type="submit"
                    className="bg-[#00daf6] text-[#00363e] w-10 h-10 rounded-full flex items-center justify-center shadow-lg active:scale-95 hover:scale-105 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined">send</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Profile Sidebar (Rightmost) */}
          <div className="hidden xl:flex w-72 flex-col gap-4 shrink-0">
            {/* User Profile Summary */}
            <div className="glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
              <h3 className="font-mono text-[10px] text-[#00daf6] uppercase mb-4 tracking-widest font-bold">
                Listener Meta
              </h3>
              <div className="space-y-4">
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] text-[#bac9cd] font-bold">LISTENER ID</span>
                  <span className="font-mono text-xs font-bold text-[#e5e2e1]">ZEMA-8291-SLM</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] text-[#bac9cd] font-bold">SUBSCRIPTION</span>
                  <span className="font-mono text-xs font-bold text-[#FFD700]">TIZITA GOLD (ANNUAL)</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] text-[#bac9cd] font-bold">LAST CONNECTED</span>
                  <span className="font-mono text-xs font-bold text-[#e5e2e1]">Addis Ababa, ET</span>
                </div>
                <div className="h-px bg-[#3b494c]/30"></div>
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] text-[#bac9cd] font-bold">DEVICE INFO</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="material-symbols-outlined text-[16px] text-[#bac9cd]">smartphone</span>
                    <span className="font-mono text-xs font-bold text-[#e5e2e1]">Samsung S23 Ultra</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#bac9cd] mt-1">App v4.2.1 (Android 14)</span>
                </div>
              </div>
            </div>

            {/* Canned Responses / Quick Actions */}
            <div className="flex-1 glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col">
              <h3 className="font-mono text-[10px] text-[#00daf6] uppercase mb-4 tracking-widest font-bold">
                Canned Ops
              </h3>
              <div className="space-y-2 overflow-y-auto custom-scrollbar flex-1 pr-1">
                <div
                  onClick={() =>
                    handleCannedResponse(
                      'Hello! Welcome to Zema Support. How can I help you today?'
                    )
                  }
                  className="p-3 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6]/40 cursor-pointer transition-colors"
                >
                  <p className="font-mono text-[10px] text-[#e5e2e1] font-bold mb-1">GREET_POLITE</p>
                  <p className="text-xs text-[#bac9cd] italic line-clamp-2">
                    "Hello! Welcome to Zema Support. How can I help you today?"
                  </p>
                </div>

                <div
                  onClick={() =>
                    handleCannedResponse(
                      "Please navigate to Settings > Storage and tap 'Clear Music Cache'..."
                    )
                  }
                  className="p-3 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6]/40 cursor-pointer transition-colors"
                >
                  <p className="font-mono text-[10px] text-[#e5e2e1] font-bold mb-1">CACHE_CLEAR_GUIDE</p>
                  <p className="text-xs text-[#bac9cd] italic line-clamp-2">
                    "Please navigate to Settings &gt; Storage and tap 'Clear Music Cache'..."
                  </p>
                </div>

                <div
                  onClick={() =>
                    handleCannedResponse(
                      "We've detected a gateway delay. I've manually cleared your receipt."
                    )
                  }
                  className="p-3 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6]/40 cursor-pointer transition-colors"
                >
                  <p className="font-mono text-[10px] text-[#e5e2e1] font-bold mb-1">TRANS_ERROR_FIX</p>
                  <p className="text-xs text-[#bac9cd] italic line-clamp-2">
                    "We've detected a gateway delay. I've manually cleared your receipt."
                  </p>
                </div>

                <div
                  onClick={() =>
                    handleCannedResponse(
                      "I'm glad we could resolve this. Thank you for using Zema!"
                    )
                  }
                  className="p-3 bg-[#1c1b1b] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6]/40 cursor-pointer transition-colors"
                >
                  <p className="font-mono text-[10px] text-[#e5e2e1] font-bold mb-1">FAREWELL_SUPPORT</p>
                  <p className="text-xs text-[#bac9cd] italic line-clamp-2">
                    "I'm glad we could resolve this. Thank you for using Zema!"
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Sticky Interaction */}
            <div className="bg-[#93000a]/10 border border-[#ffb4ab]/20 p-4 rounded-2xl flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] text-[#ffb4ab] font-bold uppercase">
                Critical Override
              </span>
              <button
                type="button"
                onClick={() => showToast('User DRM key reset successfully.')}
                className="w-full py-2 bg-[#93000a] text-[#ffb4ab] font-mono text-xs font-bold rounded-xl uppercase hover:bg-[#93000a]/80 transition-colors cursor-pointer"
              >
                Reset User Key
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
