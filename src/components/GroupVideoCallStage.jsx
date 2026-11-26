export default function GroupVideoCallStage({
  chat,
  onEndCall
}) {
  return (
    <div className="flex-1 bg-surface-container-lowest rounded-xl border border-surface-container-high p-8 flex flex-col items-center justify-center text-center gap-4">
      <div className="w-14 h-14 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-sm">
        <span className="material-symbols-outlined text-[30px]">videocam_off</span>
      </div>
      <div className="space-y-1 max-w-sm">
        <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
          Voice &amp; Video Calling Not Connected Yet
        </h3>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          {chat?.title
            ? `Real-time WebRTC calling for "${chat.title}" requires a media/signaling service that is not connected yet.`
            : 'Real-time WebRTC calling requires a media/signaling service that is not connected yet.'}
        </p>
      </div>
      {onEndCall && (
        <button
          type="button"
          onClick={onEndCall}
          className="px-4 py-2 rounded-xl glass-icon-btn-active text-on-primary font-label-md text-label-md shadow-xs"
        >
          Back to Chat
        </button>
      )}
    </div>
  );
}
