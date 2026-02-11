'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiCopy, FiDownload, FiRefreshCw, FiCheck, FiLoader } from 'react-icons/fi'

// Theme: Editorial Light - Sharp corners, tight spacing, serif headlines
const THEME_VARS = {
  '--background': '0 0% 98%',
  '--foreground': '0 0% 8%',
  '--card': '0 0% 100%',
  '--primary': '0 0% 8%',
  '--primary-foreground': '0 0% 98%',
  '--secondary': '0 0% 94%',
  '--accent': '0 80% 45%',
  '--muted': '0 0% 92%',
  '--border': '0 0% 85%',
  '--input': '0 0% 80%',
} as React.CSSProperties

const AGENT_ID = '698cb406d6e4d5c52a241304'

const TONE_OPTIONS = ['Professional', 'Casual', 'Inspirational', 'Thought Leadership']

interface GeneratedPost {
  post_text: string
  hashtags: string[]
  tone_used: string
  word_count: number
  image_description: string
}

interface AgentResponse {
  result?: GeneratedPost
  module_outputs?: {
    artifact_files?: Array<{
      file_url?: string
      name?: string
      format_type?: string
      description?: string
    }>
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-3">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-serif font-semibold text-base mt-4 mb-2" style={{ letterSpacing: '-0.02em' }}>
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-serif font-bold text-lg mt-4 mb-2" style={{ letterSpacing: '-0.02em' }}>
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-serif font-bold text-xl mt-5 mb-3" style={{ letterSpacing: '-0.02em' }}>
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-6 list-disc text-sm" style={{ lineHeight: '1.7' }}>
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-6 list-decimal text-sm" style={{ lineHeight: '1.7' }}>
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-2" />
        return (
          <p key={i} className="text-sm" style={{ lineHeight: '1.7' }}>
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

export default function Home() {
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Professional')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null)
  const [generatedImage, setGeneratedImage] = useState<string | null>(null)
  const [imageDescription, setImageDescription] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [editableText, setEditableText] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleDataMode, setSampleDataMode] = useState(false)

  const handleGenerate = async () => {
    if (!topic.trim() && !sampleDataMode) return

    setIsGenerating(true)
    setActiveAgentId(AGENT_ID)

    try {
      const actualTopic = sampleDataMode ? 'AI transforming healthcare diagnostics' : topic
      const message = `Generate a LinkedIn post about: ${actualTopic}. Tone: ${tone}.`

      const response = await callAIAgent(message, AGENT_ID) as AgentResponse

      if (response?.result) {
        setGeneratedPost(response.result)
        setEditableText(response.result.post_text || '')
        setIsEditing(false)
      }

      const imageUrl = response?.module_outputs?.artifact_files?.[0]?.file_url
      const imageDesc = response?.module_outputs?.artifact_files?.[0]?.description
      setGeneratedImage(imageUrl || null)
      setImageDescription(imageDesc || null)
    } catch (error) {
      console.error('Generation failed:', error)
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }

  const handleRegenerateText = async () => {
    if (!topic.trim() && !sampleDataMode) return
    await handleGenerate()
  }

  const handleRegenerateImage = async () => {
    if (!topic.trim() && !sampleDataMode) return

    setIsGenerating(true)
    setActiveAgentId(AGENT_ID)

    try {
      const actualTopic = sampleDataMode ? 'AI transforming healthcare diagnostics' : topic
      const message = `Generate a LinkedIn post about: ${actualTopic}. Tone: ${tone}. Focus on creating a visually striking image.`

      const response = await callAIAgent(message, AGENT_ID) as AgentResponse

      const imageUrl = response?.module_outputs?.artifact_files?.[0]?.file_url
      const imageDesc = response?.module_outputs?.artifact_files?.[0]?.description
      setGeneratedImage(imageUrl || null)
      setImageDescription(imageDesc || null)
    } catch (error) {
      console.error('Image regeneration failed:', error)
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }

  const handleCopy = async () => {
    const textToCopy = isEditing ? editableText : generatedPost?.post_text
    if (textToCopy) {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownload = () => {
    if (generatedImage) {
      const link = document.createElement('a')
      link.href = generatedImage
      link.download = 'linkedin-post-image.png'
      link.click()
    }
  }

  const toggleSampleData = () => {
    const newMode = !sampleDataMode
    setSampleDataMode(newMode)

    if (newMode) {
      setTopic('AI transforming healthcare diagnostics')
      setTone('Professional')
      setGeneratedPost({
        post_text: 'The landscape of healthcare diagnostics is being fundamentally transformed by artificial intelligence.\n\nAI-powered tools are now enabling faster, more precise detection of diseases—ranging from early cancer screening to real-time cardiac monitoring. These innovations are reducing the margin for error, increasing access to critical diagnostics, and empowering clinicians to make data-driven decisions at scale.\n\nWhat sets AI apart is its ability to process vast datasets rapidly, uncover subtle patterns invisible to the human eye, and deliver actionable insights in record time. For patients, this means quicker diagnoses, more personalized treatment recommendations, and ultimately better health outcomes.\n\nHowever, with these advancements come important responsibilities—ensuring data privacy, addressing algorithmic bias, and fostering collaboration between technologists and medical professionals.\n\nIt\'s clear: AI isn\'t replacing experts in healthcare. Instead, it\'s augmenting their abilities—equipping the healthcare workforce with robust tools to deliver exceptional care.\n\nHow is your organization embracing AI in diagnostics? What challenges and opportunities do you see ahead?',
        hashtags: ['#AIinHealthcare', '#Diagnostics', '#HealthcareInnovation', '#MedicalAI', '#DigitalHealth'],
        tone_used: 'Professional',
        word_count: 229,
        image_description: 'A professional, sleek visual showing artificial intelligence technology analyzing medical diagnostic data, with healthcare professionals reviewing results on modern digital devices.'
      })
      setEditableText('The landscape of healthcare diagnostics is being fundamentally transformed by artificial intelligence.\n\nAI-powered tools are now enabling faster, more precise detection of diseases—ranging from early cancer screening to real-time cardiac monitoring. These innovations are reducing the margin for error, increasing access to critical diagnostics, and empowering clinicians to make data-driven decisions at scale.\n\nWhat sets AI apart is its ability to process vast datasets rapidly, uncover subtle patterns invisible to the human eye, and deliver actionable insights in record time. For patients, this means quicker diagnoses, more personalized treatment recommendations, and ultimately better health outcomes.\n\nHowever, with these advancements come important responsibilities—ensuring data privacy, addressing algorithmic bias, and fostering collaboration between technologists and medical professionals.\n\nIt\'s clear: AI isn\'t replacing experts in healthcare. Instead, it\'s augmenting their abilities—equipping the healthcare workforce with robust tools to deliver exceptional care.\n\nHow is your organization embracing AI in diagnostics? What challenges and opportunities do you see ahead?')
      setGeneratedImage('https://url-shortner.studio.lyzr.ai/2c222e48')
      setImageDescription('Professional medical AI diagnostic visualization')
    } else {
      setTopic('')
      setTone('Professional')
      setGeneratedPost(null)
      setEditableText('')
      setGeneratedImage(null)
      setImageDescription(null)
    }
  }

  const charCount = topic.length

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header Bar */}
        <header className="mb-12 flex items-center justify-between border-b border-border pb-6">
          <h1 className="font-serif font-bold text-3xl" style={{ letterSpacing: '-0.02em' }}>
            LinkedIn Post Generator
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-xs font-sans text-muted-foreground">Sample Data</span>
            <button
              onClick={toggleSampleData}
              className={`relative w-12 h-6 border border-border transition-colors duration-200 ${
                sampleDataMode ? 'bg-primary' : 'bg-secondary'
              }`}
              style={{ borderRadius: '0' }}
              aria-label="Toggle sample data"
            >
              <div
                className={`absolute top-0.5 w-5 h-5 bg-card transition-transform duration-200 ${
                  sampleDataMode ? 'translate-x-6' : 'translate-x-0.5'
                }`}
                style={{ borderRadius: '0' }}
              />
            </button>
          </div>
        </header>

        {/* Input Card */}
        <div className="bg-card border border-border p-12 mb-8 shadow-none">
          <label htmlFor="topic" className="block font-sans text-sm mb-3 font-medium">
            What would you like to post about?
          </label>
          <textarea
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter your topic or idea here..."
            className="w-full bg-background border border-input p-4 text-sm font-sans focus:outline-none focus:border-primary transition-colors resize-none"
            style={{ borderRadius: '0', lineHeight: '1.7' }}
            rows={5}
            disabled={isGenerating}
          />
          <div className="mt-2 text-xs text-muted-foreground font-sans flex justify-between items-center">
            <span>Typical LinkedIn posts: 150-300 words</span>
            <span className={charCount > 500 ? 'text-accent' : ''}>{charCount} characters</span>
          </div>
        </div>

        {/* Tone Selector */}
        <div className="mb-8">
          <label className="block font-sans text-sm mb-3 font-medium">Select Tone</label>
          <div className="flex flex-wrap gap-3">
            {TONE_OPTIONS.map((toneOption) => (
              <button
                key={toneOption}
                onClick={() => setTone(toneOption)}
                disabled={isGenerating}
                className={`px-6 py-2 border text-sm font-sans transition-all ${
                  tone === toneOption
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-secondary text-foreground hover:border-primary'
                }`}
                style={{ borderRadius: '0', letterSpacing: '-0.02em' }}
              >
                {toneOption}
              </button>
            ))}
          </div>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || (!topic.trim() && !sampleDataMode)}
          className="w-full bg-primary text-primary-foreground py-4 text-sm font-sans font-medium border border-primary hover:bg-opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          style={{ borderRadius: '0', letterSpacing: '-0.02em' }}
        >
          {isGenerating ? (
            <>
              <FiLoader className="animate-spin" size={18} />
              Generating Post...
            </>
          ) : (
            'Generate Post'
          )}
        </button>

        {/* Output Section */}
        {generatedPost && (
          <div className="mt-12 space-y-8">
            {/* Post Preview Card */}
            <div className="bg-card border border-border p-12 shadow-none">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif font-bold text-xl" style={{ letterSpacing: '-0.02em' }}>
                  Generated Post
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 px-4 py-2 border border-border bg-secondary text-foreground text-xs font-sans hover:border-primary transition-all"
                    style={{ borderRadius: '0' }}
                  >
                    {copied ? (
                      <>
                        <FiCheck size={14} />
                        Copied!
                      </>
                    ) : (
                      <>
                        <FiCopy size={14} />
                        Copy
                      </>
                    )}
                  </button>
                  {generatedPost.word_count && (
                    <div className="px-4 py-2 border border-border bg-muted text-xs font-sans">
                      {generatedPost.word_count} words
                    </div>
                  )}
                </div>
              </div>

              {isEditing ? (
                <div>
                  <textarea
                    value={editableText}
                    onChange={(e) => setEditableText(e.target.value)}
                    className="w-full bg-background border border-input p-4 text-sm font-sans focus:outline-none focus:border-primary transition-colors resize-none mb-4"
                    style={{ borderRadius: '0', lineHeight: '1.7' }}
                    rows={12}
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 border border-border bg-secondary text-foreground text-xs font-sans hover:border-primary transition-all"
                      style={{ borderRadius: '0' }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2 bg-primary text-primary-foreground text-xs font-sans border border-primary hover:bg-opacity-90 transition-all"
                      style={{ borderRadius: '0' }}
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="prose max-w-none mb-6">
                    {renderMarkdown(generatedPost.post_text || '')}
                  </div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 border border-border bg-secondary text-foreground text-xs font-sans hover:border-primary transition-all"
                    style={{ borderRadius: '0' }}
                  >
                    Edit Post
                  </button>
                </div>
              )}

              {/* Hashtags */}
              {generatedPost.hashtags && Array.isArray(generatedPost.hashtags) && generatedPost.hashtags.length > 0 && (
                <div className="mt-8 pt-6 border-t border-border">
                  <h3 className="font-sans text-xs font-medium mb-3">Hashtags</h3>
                  <div className="flex flex-wrap gap-2">
                    {generatedPost.hashtags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 border border-border text-xs font-sans"
                        style={{ borderRadius: '0', color: 'hsl(0 80% 45%)' }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Image Preview Card */}
            {generatedImage && (
              <div className="bg-card border border-border p-12 shadow-none">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-serif font-bold text-xl" style={{ letterSpacing: '-0.02em' }}>
                    Generated Image
                  </h2>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleRegenerateImage}
                      disabled={isGenerating}
                      className="flex items-center gap-2 px-4 py-2 border border-border bg-secondary text-foreground text-xs font-sans hover:border-primary transition-all disabled:opacity-50"
                      style={{ borderRadius: '0' }}
                      title="Regenerate Image"
                    >
                      <FiRefreshCw size={14} className={isGenerating ? 'animate-spin' : ''} />
                      Regenerate
                    </button>
                    <button
                      onClick={handleDownload}
                      className="flex items-center gap-2 px-4 py-2 border border-border bg-secondary text-foreground text-xs font-sans hover:border-primary transition-all"
                      style={{ borderRadius: '0' }}
                    >
                      <FiDownload size={14} />
                      Download
                    </button>
                  </div>
                </div>

                <div className="relative group">
                  <img
                    src={generatedImage}
                    alt="Generated LinkedIn post image"
                    className="w-full h-auto border border-border"
                    style={{ aspectRatio: '1200/627' }}
                  />
                  {imageDescription && (
                    <div className="absolute inset-0 bg-primary bg-opacity-90 text-primary-foreground p-6 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-sm font-sans text-center" style={{ lineHeight: '1.7' }}>
                        {imageDescription}
                      </p>
                    </div>
                  )}
                </div>

                {generatedPost.image_description && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground font-sans" style={{ lineHeight: '1.7' }}>
                      {generatedPost.image_description}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Action Bar */}
            <div className="flex gap-4">
              <button
                onClick={handleRegenerateText}
                disabled={isGenerating}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 border border-border bg-secondary text-foreground text-sm font-sans hover:border-primary transition-all disabled:opacity-50"
                style={{ borderRadius: '0', letterSpacing: '-0.02em' }}
              >
                <FiRefreshCw size={16} className={isGenerating ? 'animate-spin' : ''} />
                Regenerate Text
              </button>
              <button
                onClick={handleRegenerateImage}
                disabled={isGenerating}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 border border-border bg-secondary text-foreground text-sm font-sans hover:border-primary transition-all disabled:opacity-50"
                style={{ borderRadius: '0', letterSpacing: '-0.02em' }}
              >
                <FiRefreshCw size={16} className={isGenerating ? 'animate-spin' : ''} />
                Regenerate Image
              </button>
            </div>
          </div>
        )}

        {/* Agent Status Display */}
        <div className="mt-16 pt-8 border-t border-border">
          <div className="bg-card border border-border p-6">
            <h3 className="font-sans text-xs font-medium mb-4">Powered By</h3>
            <div className="flex items-center gap-3">
              <div
                className={`w-2 h-2 ${
                  activeAgentId === AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted'
                }`}
                style={{ borderRadius: '0' }}
              />
              <div>
                <p className="text-xs font-sans font-medium">LinkedIn Post Generator Agent</p>
                <p className="text-xs text-muted-foreground font-sans">
                  Generates engaging content with professional images
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
