'use client'

import { useState, useRef, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import {
  Send,
  Search,
  Phone,
  Video,
  MoreVertical,
  Paperclip,
  Image,
  Smile,
  Check,
  CheckCheck,
  MessageSquare,
  Volume2,
} from 'lucide-react'

interface Contact {
  id: string
  name: string
  avatar?: string
  lastMessage: string
  lastMessageTime: Date
  unreadCount: number
  isOnline: boolean
  role: 'BUYER' | 'DELIVERY'
}

interface Message {
  id: string
  senderId: string
  content: string
  timestamp: Date
  status: 'SENT' | 'DELIVERED' | 'READ'
}

const mockContacts: Contact[] = [
  {
    id: 'buyer-1',
    name: 'Priya Sharma',
    lastMessage: 'Thank you for the fresh tomatoes!',
    lastMessageTime: new Date(Date.now() - 1000 * 60 * 5),
    unreadCount: 2,
    isOnline: true,
    role: 'BUYER',
  },
  {
    id: 'buyer-2',
    name: 'Rahul Mehta',
    lastMessage: 'When will my order be delivered?',
    lastMessageTime: new Date(Date.now() - 1000 * 60 * 30),
    unreadCount: 0,
    isOnline: true,
    role: 'BUYER',
  },
  {
    id: 'delivery-1',
    name: 'Vikram Singh',
    lastMessage: 'Package picked up from farm',
    lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 2),
    unreadCount: 1,
    isOnline: false,
    role: 'DELIVERY',
  },
  {
    id: 'buyer-3',
    name: 'Amit Patel',
    lastMessage: 'Can I get a bulk discount?',
    lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 5),
    unreadCount: 0,
    isOnline: false,
    role: 'BUYER',
  },
  {
    id: 'buyer-4',
    name: 'Neha Gupta',
    lastMessage: 'The potatoes were excellent quality!',
    lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 24),
    unreadCount: 0,
    isOnline: true,
    role: 'BUYER',
  },
]

const mockMessages: Record<string, Message[]> = {
  'buyer-1': [
    {
      id: 'msg-1',
      senderId: 'buyer-1',
      content: 'Hi! I received my order of tomatoes. They look fresh!',
      timestamp: new Date(Date.now() - 1000 * 60 * 60),
      status: 'READ',
    },
    {
      id: 'msg-2',
      senderId: 'farmer-1',
      content: 'Thank you! We pick them fresh every morning. How did you like the quality?',
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      status: 'READ',
    },
    {
      id: 'msg-3',
      senderId: 'buyer-1',
      content: 'They were perfect! I will definitely order again. Do you have organic carrots available?',
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      status: 'READ',
    },
    {
      id: 'msg-4',
      senderId: 'farmer-1',
      content: 'Yes! We have organic carrots in stock. Would you like to place an order?',
      timestamp: new Date(Date.now() - 1000 * 60 * 15),
      status: 'DELIVERED',
    },
    {
      id: 'msg-5',
      senderId: 'buyer-1',
      content: 'Thank you for the fresh tomatoes!',
      timestamp: new Date(Date.now() - 1000 * 60 * 5),
      status: 'SENT',
    },
  ],
  'buyer-2': [
    {
      id: 'msg-6',
      senderId: 'buyer-2',
      content: 'Hi, I placed an order for potatoes yesterday. When will it be delivered?',
      timestamp: new Date(Date.now() - 1000 * 60 * 60),
      status: 'READ',
    },
    {
      id: 'msg-7',
      senderId: 'farmer-1',
      content: 'Hello Rahul! Your order is being processed. It should be delivered by tomorrow evening.',
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      status: 'READ',
    },
    {
      id: 'msg-8',
      senderId: 'buyer-2',
      content: 'When will my order be delivered?',
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      status: 'SENT',
    },
  ],
  'delivery-1': [
    {
      id: 'msg-9',
      senderId: 'delivery-1',
      content: 'I am on my way to pick up the order from your farm.',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
      status: 'READ',
    },
    {
      id: 'msg-10',
      senderId: 'farmer-1',
      content: 'Great! The package is ready at the farm gate.',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2.5),
      status: 'READ',
    },
    {
      id: 'msg-11',
      senderId: 'delivery-1',
      content: 'Package picked up from farm',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      status: 'SENT',
    },
  ],
  'buyer-3': [
    {
      id: 'msg-12',
      senderId: 'buyer-3',
      content: 'Can I get a bulk discount if I order 100 kg of onions?',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
      status: 'READ',
    },
  ],
  'buyer-4': [
    {
      id: 'msg-13',
      senderId: 'buyer-4',
      content: 'The potatoes were excellent quality!',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
      status: 'READ',
    },
    {
      id: 'msg-14',
      senderId: 'farmer-1',
      content: 'Thank you Neha! We appreciate your feedback. Come back anytime!',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 23),
      status: 'READ',
    },
  ],
}

export default function FarmerMessagesPage() {
  const { user } = useAuthStore()
  const { lang } = useI18nStore()
  const { speakTelugu } = useTeluguSpeech()
  const [contacts] = useState<Contact[]>(mockContacts)
  const [messages, setMessages] = useState<Record<string, Message[]>>(mockMessages)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(contacts[0])
  const [newMessage, setNewMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const filteredContacts = (Array.isArray(contacts) ? contacts : []).filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const currentMessages = selectedContact ? messages[selectedContact.id] || [] : []

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [currentMessages])

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedContact) return

    const message: Message = {
      id: `msg-${Date.now()}`,
      senderId: 'farmer-1',
      content: newMessage.trim(),
      timestamp: new Date(),
      status: 'SENT',
    }

    setMessages({
      ...messages,
      [selectedContact.id]: [...(messages[selectedContact.id] || []), message],
    })
    setNewMessage('')

    // Simulate delivery status update
    setTimeout(() => {
      setMessages((prev) => ({
        ...prev,
        [selectedContact.id]: (prev[selectedContact.id] || []).map((m) =>
          m.id === message.id ? { ...m, status: 'DELIVERED' as const } : m
        ),
      }))
    }, 1000)

    // Simulate auto-reply
    setTimeout(() => {
      const autoReply: Message = {
        id: `msg-${Date.now() + 1}`,
        senderId: selectedContact.id,
        content: 'Thank you for your message! I will get back to you shortly.',
        timestamp: new Date(),
        status: 'SENT',
      }
      setMessages((prev) => ({
        ...prev,
        [selectedContact.id]: [...(prev[selectedContact.id] || []), autoReply],
      }))
    }, 2000)
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'READ':
        return <CheckCheck className="h-3.5 w-3.5 text-blue-500" />
      case 'DELIVERED':
        return <CheckCheck className="h-3.5 w-3.5 text-gray-400" />
      default:
        return <Check className="h-3.5 w-3.5 text-gray-400" />
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          {lang === 'te' ? 'సందేశాలు' : 'Messages'}
          <button
            type="button"
            onClick={() => speakTelugu(
              lang === 'te'
                ? 'కస్టమర్లు మరియు డెలివరీ పార్ట్నర్లతో సంభాషించండి.'
                : 'Communicate with buyers and delivery partners.'
            )}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </h1>
        <p className="text-gray-500">
          {lang === 'te' ? 'కొనుగోసుదారులు మరియు డెలివరీ పార్ట్నర్లతో సంభాషించండి' : 'Communicate with buyers and delivery partners'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-220px)]">
        {/* Conversation List */}
        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm lg:col-span-1 flex flex-col">
          <div className="p-4 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder={lang === 'te' ? 'సంభాషణలను శోధించండి...' : 'Search conversations...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            <div className="divide-y divide-gray-50">
              {(Array.isArray(filteredContacts) ? filteredContacts : []).map((contact) => (
                <button
                  key={contact.id}
                  onClick={() => setSelectedContact(contact)}
                  className={`w-full p-4 flex items-center gap-3 hover:bg-gray-50 transition-colors text-left ${
                    selectedContact?.id === contact.id ? 'bg-farmer-50 border-r-2 border-farmer-500' : ''
                  }`}
                >
                  <div className="relative">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback
                        className={`font-bold ${
                          contact.role === 'DELIVERY'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {contact.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    {contact.isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900 text-sm truncate">
                        {contact.name}
                      </span>
                      <span className="text-xs text-gray-400">{formatTime(contact.lastMessageTime)}</span>
                    </div>
                    <p className="text-sm text-gray-500 truncate mt-0.5">{contact.lastMessage}</p>
                  </div>
                  {contact.unreadCount > 0 && (
                    <Badge className="bg-farmer-500 text-white px-2 py-0.5 text-xs">
                      {contact.unreadCount}
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        </Card>

        {/* Message Thread */}
        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm lg:col-span-2 flex flex-col">
          {selectedContact ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback
                        className={`font-bold ${
                          selectedContact.role === 'DELIVERY'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {selectedContact.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    {selectedContact.isOnline && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{selectedContact.name}</h3>
                    <p className="text-xs text-gray-500">
                      {selectedContact.isOnline ? (lang === 'te' ? 'ఆన్‌లైన్' : 'Online') : (lang === 'te' ? 'ఆఫ్‌లైన్' : 'Offline')} • {selectedContact.role}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                    <Phone className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                    <Video className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                    <MoreVertical className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4 bg-gray-50/50">
                <div className="space-y-4">
                  {(Array.isArray(currentMessages) ? currentMessages : []).map((message) => {
                    const isFarmer = message.senderId === 'farmer-1'
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isFarmer ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] ${
                            isFarmer
                              ? 'bg-farmer-500 text-white rounded-2xl rounded-br-md'
                              : 'bg-white text-gray-900 rounded-2xl rounded-bl-md border border-gray-100'
                          } px-4 py-2.5 shadow-sm`}
                        >
                          <p className="text-sm">{message.content}</p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 ${
                              isFarmer ? 'text-white/70' : 'text-gray-400'
                            }`}
                          >
                            <span className="text-xs">
                              {message.timestamp.toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isFarmer && getStatusIcon(message.status)}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Message Input */}
              <div className="p-4 border-t border-gray-100 bg-white">
                <div className="flex items-center gap-3">
                  <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                    <Paperclip className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                    <Image className="h-5 w-5" />
                  </Button>
                  <Input
                    placeholder={lang === 'te' ? 'సందేశం రాయండి...' : 'Type a message...'}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        handleSendMessage()
                      }
                    }}
                    className="flex-1"
                  />
                  <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-700">
                    <Smile className="h-5 w-5" />
                  </Button>
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="bg-farmer-500 hover:bg-farmer-600 text-white rounded-full h-10 w-10 p-0"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="font-medium">Select a conversation</p>
                <p className="text-sm">Choose a conversation from the list to start chatting</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
