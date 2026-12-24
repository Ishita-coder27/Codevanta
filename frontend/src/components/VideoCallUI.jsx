import {
  CallingState,
  CancelCallButton,
  ReactionsButton,
  ScreenShareButton,
  SpeakerLayout,
  SpeakingWhileMutedNotification,
  ToggleAudioPublishingButton,
  ToggleVideoPublishingButton,
  useCallStateHooks,
} from "@stream-io/video-react-sdk";
import { CircleIcon, Loader2Icon, MessageSquareIcon, SquareIcon, UsersIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Channel, Chat, MessageInput, MessageList, Window } from "stream-chat-react";

import "@stream-io/video-react-sdk/dist/css/styles.css";
import "stream-chat-react/dist/css/v2/index.css";
import "./video-call.css"; // after Stream's own styles, so that ours win

const headerButton = "h-9 px-3 rounded-lg border border-line text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors";

function VideoCallUI({ chatClient, channel, isHost, onStartRecording, onStopRecording, isRecording: recordingState }) {
  const navigate = useNavigate();
  const { useCallCallingState, useParticipantCount, useIsCallRecordingInProgress } = useCallStateHooks();
  const callingState = useCallCallingState();
  const participantCount = useParticipantCount();
  const recordingInProgress = useIsCallRecordingInProgress();
  const isRecording = recordingInProgress || recordingState;
  const [isChatOpen, setIsChatOpen] = useState(false);

  if (callingState === CallingState.JOINING) {
    return (
      <div className="h-full flex items-center justify-center bg-page">
        <div className="text-center">
          <Loader2Icon className="size-10 mx-auto animate-spin text-accent mb-4" />
          <p className="text-dim">Joining the call...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="session-call str-video h-full relative flex flex-col gap-3 p-3 overflow-hidden bg-page">
      <div className="flex flex-wrap items-center gap-2 bg-surface p-2.5 rounded-lg border border-line">
        <div className="flex items-center gap-2 px-1.5 mr-auto text-sm font-semibold text-fg">
          <span className="size-2 rounded-full bg-good animate-pulse" />
          <UsersIcon className="size-4 text-dim" />
          {participantCount} online
        </div>
        {isHost && onStartRecording && onStopRecording ? (
          <button
            onClick={isRecording ? onStopRecording : onStartRecording}
            className={`${headerButton} ${isRecording ? "bg-bad-soft text-bad" : "text-fg hover:bg-raised"}`}
          >
            {isRecording ? <SquareIcon className="size-3.5 fill-current" /> : <CircleIcon className="size-3.5 fill-current text-bad" />}
            {isRecording ? "Stop recording" : "Record"}
          </button>
        ) : (
          isRecording && <span className={`${headerButton} bg-bad-soft text-bad`}>Recording</span>
        )}
        {chatClient && channel && (
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            aria-expanded={isChatOpen}
            className={`${headerButton} ${isChatOpen ? "bg-accent text-ink" : "text-fg hover:bg-raised"}`}
          >
            <MessageSquareIcon className="size-4" />
            Chat
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 relative rounded-lg overflow-hidden border border-line bg-surface">
        <SpeakerLayout />

        {/* The chat covers the video but not the call buttons, so you can always mute or leave */}
        {chatClient && channel && isChatOpen && (
          <div className="session-chat absolute inset-0 z-10 flex flex-col bg-surface">
            <div className="flex items-center justify-between py-2.5 pl-4 pr-2 border-b border-line">
              <h3 className="font-semibold text-fg">Chat</h3>
              <button onClick={() => setIsChatOpen(false)} aria-label="Close chat" className="p-2 rounded-lg text-dim hover:text-fg hover:bg-raised transition-colors">
                <XIcon className="size-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <Chat client={chatClient}>
                <Channel channel={channel}>
                  <Window>
                    <MessageList />
                    <MessageInput />
                  </Window>
                </Channel>
              </Chat>
            </div>
          </div>
        )}
      </div>

      <div className="str-video__call-controls bg-surface rounded-lg border border-line">
        <SpeakingWhileMutedNotification>
          <ToggleAudioPublishingButton />
        </SpeakingWhileMutedNotification>
        <ToggleVideoPublishingButton />
        <ReactionsButton />
        <ScreenShareButton />
        <CancelCallButton onLeave={() => navigate("/dashboard")} />
      </div>
    </div>
  );
}

export default VideoCallUI;
