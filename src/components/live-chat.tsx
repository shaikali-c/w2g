import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  forwardRef,
  type ReactNode,
} from "react"
import { cn } from "../utils/cn"

/* ------------------------------------------------------------------ */
/*  Public Types                                                       */
/* ------------------------------------------------------------------ */

export interface LiveChatHandle {
  /** Send a message from "me" with full animation + status lifecycle */
  sendMessage: (text: string) => void
  /** Push a message from "them" with slide-in + glow animation */
  receiveMessage: (text: string) => void
  /** Show / hide the typing indicator manually */
  setTyping: (on: boolean) => void
  /** Clear all messages */
  clear: () => void
}

export interface LiveChatProps {
  /** Display name of the other person */
  personName?: string
  /** Single character shown inside the avatar circle */
  personAvatar?: string
  /** Called when the user sends a message — return a string to auto-reply */
  onSend?: (text: string) => void | string | Promise<void | string>
  /** Custom content for the video area (top 35%) */
  videoSlot?: ReactNode
  /** Extra class on the outermost wrapper */
  className?: string
  /** Pre-populate with messages */
  initialMessages?: Array<{ sender: "me" | "them"; text: string }>
}

/* ------------------------------------------------------------------ */
/*  Internal Types                                                     */
/* ------------------------------------------------------------------ */

type Status = "sending" | "delivered" | "read"

interface Message {
  id: string
  sender: "me" | "them"
  text: string
  time: string
  status?: Status
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

const LiveChat = forwardRef<LiveChatHandle, LiveChatProps>(
  (
    {
      personName = "Mara",
      personAvatar = "M",
      onSend,
      videoSlot,
      className,
      initialMessages = [],
    },
    ref
  ) => {
    /* ---- state ---- */
    const [messages, setMessages] = useState<Message[]>(
      initialMessages.map((m, i) => ({
        id: `init-${i}`,
        sender: m.sender,
        text: m.text,
        time: nowTime(),
        status: m.sender === "me" ? "read" : undefined,
      }))
    )
    const [input, setInput] = useState("")
    const [isTyping, setIsTyping] = useState(false)
    const [pulseSend, setPulseSend] = useState(false)

    const scrollRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    /* ---- imperative API ---- */
    useImperativeHandle(ref, () => ({
      sendMessage(text: string) {
        pushMessage(text, "me")
      },
      receiveMessage(text: string) {
        pushMessage(text, "them")
      },
      setTyping(on: boolean) {
        setIsTyping(on)
      },
      clear() {
        setMessages([])
      },
    }))

    /* ---- helpers ---- */
    function pushMessage(text: string, sender: "me" | "them") {
      const id = crypto.randomUUID()
      const msg: Message = {
        id,
        sender,
        text,
        time: nowTime(),
        status: sender === "me" ? "sending" : undefined,
      }
      setMessages((prev) => [...prev, msg])

      if (sender === "me") {
        // Status lifecycle: sending → delivered → read
        setTimeout(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === id && m.status === "sending"
                ? { ...m, status: "delivered" }
                : m
            )
          )
        }, 600)
        setTimeout(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === id && m.status === "delivered"
                ? { ...m, status: "read" }
                : m
            )
          )
        }, 1200)
      }
    }

    /* ---- auto-scroll ---- */
    useEffect(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      })
    }, [messages, isTyping])

    /* ---- auto-grow textarea ---- */
    useEffect(() => {
      const ta = textareaRef.current
      if (!ta) return
      ta.style.height = "auto"
      ta.style.height = Math.min(ta.scrollHeight, 120) + "px"
    }, [input])

    /* ---- send handler ---- */
    function send() {
      const text = input.trim()
      if (!text) return

      setInput("")
      setPulseSend(true)
      setTimeout(() => setPulseSend(false), 350)
      pushMessage(text, "me")

      // Notify parent
      if (onSend) {
        const result = onSend(text)
        // If onSend returns a string, auto-reply with it
        if (typeof result === "string") {
          setIsTyping(true)
          setTimeout(() => {
            setIsTyping(false)
            pushMessage(result, "them")
          }, 1400)
        } else if (result instanceof Promise) {
          result.then((r) => {
            if (typeof r === "string") {
              setIsTyping(true)
              setTimeout(() => {
                setIsTyping(false)
                pushMessage(r, "them")
              }, 1400)
            }
          })
        }
      }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        send()
      }
    }

    /* ---- render ---- */
    return (
      <div className={cn("flex w-full justify-center bg-zinc-950", className)}>
        <div className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-zinc-950 sm:border-x sm:border-white/5">
          {/* Video area */}
          {videoSlot ?? <DefaultVideoStage personName={personName} />}

          {/* Chat header */}

          {/* Messages */}
          <div
            ref={scrollRef}
            className="chat-scroll flex-1 overflow-y-auto px-4 py-4"
          >
            <div className="space-y-2.5">
              {messages.map((m) => (
                <Bubble key={m.id} message={m} avatar={personAvatar} />
              ))}
              {isTyping && <TypingIndicator avatar={personAvatar} />}
              <div className="h-1" />
            </div>
          </div>

          {/* Input bar */}
          <div className="border-t border-white/[0.06] bg-zinc-950/90 px-3 py-3 backdrop-blur-md">
            <div className="flex items-end gap-2 rounded-2xl border border-white/[0.08] bg-zinc-900/60 p-2 transition-all duration-300 focus-within:border-indigo-500/50 focus-within:bg-zinc-900 focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.10)]">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message…"
                className="max-h-[120px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                onClick={send}
                disabled={!input.trim()}
                aria-label="Send message"
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-900/40 transition-all duration-200",
                  "hover:from-indigo-400 hover:to-violet-500 active:scale-90",
                  "disabled:cursor-not-allowed disabled:from-zinc-700 disabled:to-zinc-700 disabled:opacity-40 disabled:shadow-none",
                  pulseSend && "send-pop"
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="M22 2 11 13" />
                  <path d="M22 2 15 22l-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
            <p className="mt-2 px-2 text-center text-[10px] text-zinc-600">
              Enter to send · Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>
    )
  }
)

LiveChat.displayName = "LiveChat"
export default LiveChat

/* ================================================================== */
/*  Sub-components (private)                                           */
/* ================================================================== */

/* ---- Default video stage ---- */
function DefaultVideoStage({ personName }: { personName: string }) {
  return (
    <div className="relative h-[35%] min-h-[160px] w-full shrink-0 overflow-hidden bg-zinc-900">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-zinc-900 to-violet-950" />
      <div className="absolute top-6 -left-10 h-40 w-40 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="absolute -right-8 bottom-0 h-44 w-44 rounded-full bg-violet-600/20 blur-3xl" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="video-sheen absolute -inset-y-10 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
      </div>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7 text-white/60"
          >
            <path d="M23 7l-7 5 7 5V7z" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
          </svg>
        </div>
      </div>

      <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm">
        <span className="live-dot h-2 w-2 rounded-full bg-red-500" />
        <span className="text-[10px] font-bold tracking-wider text-white/80">
          LIVE
        </span>
      </div>

      <div className="absolute top-3 right-3 rounded-full bg-black/40 px-2.5 py-1 text-[10px] text-white/70 backdrop-blur-sm">
        1080p · 60fps
      </div>

      <div className="absolute bottom-3 left-3 rounded-full bg-black/40 px-2.5 py-1 text-[10px] text-white/70 backdrop-blur-sm">
        {personName} · Camera
      </div>
    </div>
  )
}

/* ---- Message bubble ---- */
function Bubble({ message, avatar }: { message: Message; avatar: string }) {
  const isMe = message.sender === "me"
  const isSending =
    message.sender === "me" &&
    (message.status === "sending" || message.status === "delivered")

  return (
    <div
      className={cn(
        "flex w-full items-end gap-2",
        isMe ? "anim-out justify-end" : "anim-in justify-start"
      )}
    >
      {!isMe && (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-bold text-white shadow-md shadow-indigo-900/30">
          {avatar}
        </div>
      )}

      <div className="max-w-[80%] sm:max-w-[70%]">
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed",
            isMe
              ? cn(
                  "rounded-br-sm bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-900/25",
                  isSending && "send-glow"
                )
              : "recv-glow rounded-bl-sm border border-white/[0.06] bg-zinc-800/70 text-zinc-100 shadow-sm"
          )}
        >
          <p className="break-words whitespace-pre-wrap">{message.text}</p>
        </div>

        <div
          className={cn(
            "mt-1 flex items-center gap-1.5 px-1",
            isMe ? "justify-end" : "justify-start"
          )}
        >
          <span className="text-[10px] text-zinc-500">{message.time}</span>
          {isMe && <StatusIcon status={message.status ?? "read"} />}
        </div>
      </div>
    </div>
  )
}

/* ---- Status icon (sending → delivered → read) ---- */
function StatusIcon({ status }: { status: Status }) {
  if (status === "sending") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="h-3.5 w-3.5 text-zinc-500"
      >
        <circle
          cx="8"
          cy="8"
          r="6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="4 6"
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 8 8"
            to="360 8 8"
            dur="1.2s"
            repeatCount="indefinite"
          />
        </circle>
      </svg>
    )
  }

  if (status === "delivered") {
    return (
      <svg
        viewBox="0 0 16 11"
        fill="none"
        className="h-3.5 w-3.5 text-zinc-500"
      >
        <path
          d="M4.5 7L2 4.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 7L10 1.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 7L6 4.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 7L14 1.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  // read — double blue checks with draw animation
  return (
    <svg
      viewBox="0 0 16 11"
      fill="none"
      className="read-anim h-3.5 w-3.5 text-indigo-400"
    >
      <path
        d="M4.5 7L2 4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="check-anim"
      />
      <path
        d="M4.5 7L10 1.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="check-anim"
      />
      <path
        d="M8.5 7L6 4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="check-anim"
        style={{ animationDelay: "0.25s" }}
      />
      <path
        d="M8.5 7L14 1.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="check-anim"
        style={{ animationDelay: "0.25s" }}
      />
    </svg>
  )
}

/* ---- Typing indicator ---- */
function TypingIndicator({ avatar }: { avatar: string }) {
  return (
    <div className="anim-in flex items-end gap-2">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[10px] font-bold text-white shadow-md shadow-indigo-900/30">
        {avatar}
      </div>
      <div className="flex items-center gap-[5px] rounded-2xl rounded-bl-sm border border-white/[0.06] bg-zinc-800/70 px-4 py-3.5 shadow-sm">
        <span
          className="typing-dot h-[7px] w-[7px] rounded-full bg-zinc-400"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="typing-dot h-[7px] w-[7px] rounded-full bg-zinc-400"
          style={{ animationDelay: "160ms" }}
        />
        <span
          className="typing-dot h-[7px] w-[7px] rounded-full bg-zinc-400"
          style={{ animationDelay: "320ms" }}
        />
      </div>
    </div>
  )
}
