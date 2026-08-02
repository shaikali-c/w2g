// App.jsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message"
import { Send } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Marker, MarkerContent } from "./components/ui/marker"
import VideoPlayer, { type RemoteVideoUpdate, type VideoPlayerHandle } from "./components/videoplayer"
import JoinScreen from "./components/joinscreen"

type MessageType =
  | { type: "message"; name: string; message: string; pic: number }
  | { type: "alert"; message: string }

export function App() {
  const wsRef = useRef<WebSocket | null>(null)
  const playerRef = useRef<VideoPlayerHandle | null>(null)
  const messagesRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const [messages, setMessages] = useState<MessageType[]>([])
  const initialName = localStorage.getItem("watch-party-name") ?? ""
  const [name, setName] = useState(initialName)
  const [nameInput, setNameInput] = useState(initialName)
  const [join, setJoin] = useState(false)
  const [pic, setPic] = useState(0)

  const handleWebSocketMessage = useCallback((msg: any) => {
    console.log("WebSocket message:", msg.type, msg.action)

    if (msg.type === "sync") {
      console.log(`🔄 Sync received: ${msg.action}`, msg)

      const update: RemoteVideoUpdate = {}

      if (msg.action === "SEEK") {
        if (msg.time !== undefined) {
          update.currentTime = msg.time
        }
      } else {
        // VIDEO_STATE, PLAY, PAUSE
        if (msg.isPlaying !== undefined) {
          update.isPlaying = msg.isPlaying
        }
        if (msg.currentTime !== undefined) {
          update.currentTime = msg.currentTime
        }
      }

      playerRef.current?.applyRemoteUpdate(update)
      return
    }

    // Handle heartbeat
    if (msg.type === "heartbeat") {
      return
    }

    // Handle regular messages
    const { action, name: senderName, message, pic: senderPic } = msg

    switch (action) {
      case "JOIN":
      case "LEFT":
        setMessages((prev) => [
          ...prev,
          {
            type: "alert",
            message: message || `${senderName} ${action === "JOIN" ? "joined" : "left"}`,
          },
        ])
        break

      case "MESSAGE":
        setMessages((prev) => [
          ...prev,
          {
            type: "message",
            name: senderName,
            message: message,
            pic: senderPic,
          },
        ])
        break

      default:
        console.log("Unknown action:", action)
    }
  }, [])

  // WebSocket connection
  useEffect(() => {
    if (!name || !join) return

    const hostName = import.meta.env.VITE_URL
    const ws = new WebSocket(`ws://${hostName}/ws`)
    wsRef.current = ws

    ws.onopen = () => {
      console.log("WebSocket connected")
      ws.send(
        JSON.stringify({
          action: "JOIN",
          name,
          pic,
        })
      )
    }

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        handleWebSocketMessage(msg)
      } catch (error) {
        console.error("Error parsing WebSocket message:", error)
      }
    }

    ws.onerror = (error) => {
      console.error("WebSocket error:", error)
      setMessages((prev) => [
        ...prev,
        {
          type: "alert",
          message: "Connection error. Please refresh the page.",
        },
      ])
    }

    ws.onclose = () => {
      console.log("WebSocket disconnected")
    }

    return () => {
      ws.close()
    }
  }, [name, join, pic, handleWebSocketMessage])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesRef.current?.scrollTo({
      top: messagesRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [messages])

  const sendMessage = useCallback(() => {
    const input = inputRef.current
    const message = input?.value?.trim()

    if (!message || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return
    }

    wsRef.current.send(
      JSON.stringify({
        action: "MESSAGE",
        name,
        message,
        pic,
      })
    )

    setMessages((prev) => [
      ...prev,
      {
        type: "message",
        message,
        name,
        pic,
      },
    ])

    if (input) {
      input.value = ""
      input.focus()
    }
  }, [name, pic])

  const handleVideoPlay = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected')
      return
    }

    wsRef.current.send(
      JSON.stringify({
        action: "PLAY",
        name,
        pic,
      })
    )
  }, [name, pic])

  const handleVideoPause = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected')
      return
    }

    wsRef.current.send(
      JSON.stringify({
        action: "PAUSE",
        name,
        pic,
      })
    )
  }, [name, pic])

  const handleVideoSeek = useCallback((time: number) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected')
      return
    }

    wsRef.current.send(
      JSON.stringify({
        action: "SEEK",
        time,
        name,
        pic,
      })
    )
  }, [name, pic])

  if (!join) {
    return (
      <JoinScreen
        nameInput={nameInput}
        setNameInput={setNameInput}
        pic={pic}
        setPic={setPic}
        onJoin={() => {
          const trimmed = nameInput.trim()
          if (!trimmed) return
          localStorage.setItem("watch-party-name", trimmed)
          setName(trimmed)
          setJoin(true)
        }}
      />
    )
  }

  return (
    <div className="flex h-full justify-center bg-neutral-950">
      <main className="grid w-full max-w-5xl grid-rows-[30dvh_60svh_auto] p-5 pb-0 md:grid-cols-[1fr_30vw] md:grid-rows-[87dvh] md:gap-30 md:py-10 md:pb-0">
        <VideoPlayer
          videoUrl={`http://${import.meta.env.VITE_URL}/movie`}
          ref={playerRef}
          onPlay={handleVideoPlay}
          onPause={handleVideoPause}
          onSeek={handleVideoSeek}
        />
        <div className="relative flex flex-col gap-6 pt-5 md:pt-0">
          <div
            ref={messagesRef}
            className="hide-scrollbar flex flex-col min-h-0 flex-1 gap-6 overflow-y-auto scroll-smooth py-5 md:pt-0 md:scroll-fade-none"
          >
            {messages.map((item, index) => {
              if (item.type === "alert") {
                return (
                  <Marker variant="separator" key={index}>
                    <MarkerContent>{item.message}</MarkerContent>
                  </Marker>
                )
              }

              const ownMsg = item.name === name

              return (
                <Message
                  align={ownMsg ? "end" : "start"}
                  key={index}
                  className={`${ownMsg ? "message" : "messageLeft"} opacity-0`}
                >
                  <MessageAvatar>
                    <Avatar>
                      <AvatarImage
                        src={item.pic === 0 ? "/aladdin.jpg" : "/cindrella.jpg"}
                        alt={item.name}
                      />
                      <AvatarFallback>
                        {item.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </MessageAvatar>

                  <MessageContent className="max-w-xs">
                    <Bubble variant={ownMsg ? "default" : "secondary"}>
                      <BubbleContent className="text-base">
                        {item.message}
                      </BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>
              )
            })}
          </div>
          <div className="sticky bottom-0 w-full bg-neutral-950 pt-2 pb-0">
            <div className="relative w-full">
              <input
                inputMode="url"
                autoCapitalize="off"
                spellCheck="false"
                autoComplete="new-password"
                autoCorrect="off"
                enterKeyHint="send"
                ref={inputRef}
                type="text"
                placeholder="Type your message..."
                className="w-full rounded-full border border-neutral-800 bg-neutral-900/80 py-5 pr-16 pl-5 text-white outline-0 backdrop-blur-md placeholder:text-neutral-500"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
              />
              <button
                onClick={sendMessage}
                type="button"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-blue-500 p-2.5 text-white transition-all hover:bg-blue-600 active:scale-95"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
