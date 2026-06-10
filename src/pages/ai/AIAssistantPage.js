import React, { useState, useRef, useEffect } from 'react';
import { Box, Card, Typography, TextField, IconButton, Chip, Avatar, CircularProgress, Divider, Alert } from '@mui/material';
import { useTheme } from '@mui/material/styles';

import { useDispatch } from 'react-redux';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { aiAPI } from '@/services/api';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import TranslateIcon from '@mui/icons-material/Translate';

const suggestedPrompts = [
  { text: 'Client ka GST pending hai', lang: 'HI' },
  { text: 'Kaunsa ITR file karna hai?', lang: 'HI' },
  { text: 'GSTR-3B due date this month?', lang: 'EN' },
  { text: 'Late filing penalty calculate karo', lang: 'HI' },
  { text: 'Which clients have overdue ITR?', lang: 'EN' },
  { text: 'Send payment reminder to all pending clients', lang: 'EN' },
];

const backendUnavailableMessage = 'AI is running in free/local mode. Add OPENAI_API_KEY later for real OpenAI answers and enable MongoDB Atlas Vector Search when your index is ready.';

const TypingIndicator = () => (
  <Box sx={{ display: 'flex', gap: 0.5, p: 1.5 }}>
    {[0,1,2].map(i => (
      <Box key={i} sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#6366F1', animation: 'typingDot 1.2s infinite', animationDelay: `${i*0.2}s`, '@keyframes typingDot': { '0%,60%,100%': { transform: 'translateY(0)' }, '30%': { transform: 'translateY(-8px)' } } }} />
    ))}
  </Box>
);

const MessageBubble = ({ msg, onCopy }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isAI = msg.role === 'assistant';

  const renderContent = (text) => text.split('\n').map((line, i, arr) => {
    const bold = line.replace(/\*\*(.*?)\*\*/g, (_, t) => `<strong>${t}</strong>`);
    return <span key={i} dangerouslySetInnerHTML={{ __html: bold + (i < arr.length - 1 ? '<br/>' : '') }} />;
  });

  return (
    <Box sx={{ display: 'flex', gap: 1.5, flexDirection: isAI ? 'row' : 'row-reverse', alignItems: 'flex-start', mb: 2, animation: 'fadeInUp 0.3s ease forwards' }}>
      <Avatar sx={{ width: 34, height: 34, flexShrink: 0, background: isAI ? 'linear-gradient(135deg,#6366F1,#8B5CF6)' : '#374151' }}>
        {isAI ? <SmartToyIcon sx={{ fontSize: 18 }} /> : <PersonIcon sx={{ fontSize: 18 }} />}
      </Avatar>
      <Box sx={{ maxWidth: '78%' }}>
        <Box sx={{ p: 2, borderRadius: isAI ? '4px 16px 16px 16px' : '16px 4px 16px 16px', background: isAI ? (isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.06)') : 'linear-gradient(135deg,#6366F1,#8B5CF6)', border: isAI ? '1px solid rgba(99,102,241,0.2)' : 'none', color: isAI ? 'text.primary' : '#fff' }}>
          <Typography sx={{ fontSize: 13.5, lineHeight: 1.7, fontFamily: "'Outfit',sans-serif" }}>{renderContent(msg.content)}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5, px: 0.5, justifyContent: isAI ? 'flex-start' : 'flex-end' }}>
          <Typography sx={{ fontSize: 11, color: 'text.disabled', fontFamily: "'JetBrains Mono',monospace" }}>{msg.timestamp}</Typography>
          {isAI && <IconButton size="small" onClick={() => onCopy(msg.content)} sx={{ p: 0.25, opacity: 0.5, '&:hover': { opacity: 1 } }}><ContentCopyIcon sx={{ fontSize: 12 }} /></IconButton>}
        </Box>
      </Box>
    </Box>
  );
};

const AIAssistantPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Hello! I am TaxFlow AI. I answer from your backend /api/ai/ask using OpenAI + your knowledge base when OPENAI_API_KEY is configured. Ask me GST, ITR, compliance, client or document questions.',
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiConfig, setAiConfig] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isTyping]);
  useEffect(() => { aiAPI.getConfig?.().then(setAiConfig).catch(() => null); }, []);

  const handleSend = async (text = input) => {
    if (!text.trim()) return;
    const userMsg = { id: Date.now(), role: 'user', content: text, timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) };
    setMessages(p => [...p, userMsg]);
    setInput('');
    setIsTyping(true);
    try {
      const result = await aiAPI.ask(text, { useRag: true });
      const answer = result?.answer || backendUnavailableMessage;
      const sourceList = result?.sources || result?.context || [];
      const sources = Array.isArray(sourceList) && sourceList.length
        ? `\n\n**Sources used:** ${sourceList.map((item) => item.title || item.source).filter(Boolean).slice(0, 3).join(', ')}`
        : '';
      const mode = result?.provider ? `\n\n**Mode:** ${result.provider}` : '';
      const aiMsg = { id: Date.now() + 1, role: 'assistant', content: `${answer}${sources}${mode}`, timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) };
      setMessages(p => [...p, aiMsg]);
    } catch (error) {
      const aiMsg = { id: Date.now() + 1, role: 'assistant', content: error.response?.data?.message || backendUnavailableMessage, timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) };
      setMessages(p => [...p, aiMsg]);
      dispatch(showSnackbar({ message: 'AI request failed. Check backend and OPENAI_API_KEY.', severity: 'error' }));
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopy = (text) => { navigator.clipboard?.writeText(text).then(() => dispatch(showSnackbar({ message: 'Copied!', severity: 'success' }))); };

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards', height: 'calc(100vh - 140px)', display: 'flex', gap: 2.5 }}>
      {/* Sidebar */}
      <Card sx={{ width: 280, flexShrink: 0, display: { xs: 'none', lg: 'flex' }, flexDirection: 'column', p: 2.5, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: 2, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AutoAwesomeIcon sx={{ color: '#fff', fontSize: 20 }} />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 15 }}>AI Tax Assistant</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#10B981', animation: 'pulse 2s infinite', '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.4 } } }} />
              <Typography sx={{ fontSize: 11, color: '#10B981', fontWeight: 600 }}>Online</Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, px: 1.5, py: 1, borderRadius: 2, bgcolor: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
          <TranslateIcon sx={{ fontSize: 18, color: '#F59E0B' }} />
          <Typography sx={{ fontSize: 12, color: '#F59E0B', fontWeight: 600 }}>Hinglish + English supported</Typography>
        </Box>

        {aiConfig && (
          <Alert severity={aiConfig.openAIConfigured ? 'success' : 'info'} sx={{ mb: 2, fontSize: 11, '& .MuiAlert-message': { p: 0 } }}>
            {aiConfig.openAIConfigured ? `OpenAI active · ${aiConfig.vectorSearchProvider}` : `Free mode · ${aiConfig.embeddingProvider} embeddings`}
          </Alert>
        )}

        <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: "'JetBrains Mono',monospace" }}>Quick Prompts</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, flex: 1, overflowY: 'auto' }}>
          {suggestedPrompts.map((p, i) => (
            <Box key={i} onClick={() => handleSend(p.text)} sx={{ p: 1.5, borderRadius: 2, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 1, border: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}`, transition: 'all 0.2s ease', '&:hover': { borderColor: '#6366F1', bgcolor: 'rgba(99,102,241,0.05)' } }}>
              <Chip label={p.lang} size="small" sx={{ fontSize: 9, height: 18, bgcolor: p.lang === 'HI' ? 'rgba(245,158,11,0.1)' : 'rgba(99,102,241,0.1)', color: p.lang === 'HI' ? '#F59E0B' : '#818CF8', fontWeight: 700, minWidth: 28 }} />
              <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.4 }}>{p.text}</Typography>
            </Box>
          ))}
        </Box>

        <Divider sx={{ my: 2 }} />
        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: isDark ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <Typography sx={{ fontSize: 12, color: '#818CF8', fontWeight: 600, mb: 0.25 }}>🧠 Trained on Indian Tax Law</Typography>
          <Typography sx={{ fontSize: 11, color: 'text.disabled' }}>Uses backend AI + knowledge chunks from MongoDB. Configure OpenAI key for real answers.</Typography>
        </Box>
      </Card>

      {/* Chat */}
      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', p: 0 }}>
        <Box sx={{ px: 3, py: 2, borderBottom: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}`, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 36, height: 36, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><SmartToyIcon sx={{ fontSize: 18 }} /></Avatar>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 15 }}>TaxFlow AI Assistant</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Ask in Hindi, Hinglish or English — GST, ITR, compliance & client queries</Typography>
          </Box>
          <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
            <Chip label="Hinglish" size="small" icon={<TranslateIcon />} sx={{ bgcolor: 'rgba(245,158,11,0.1)', color: '#F59E0B', fontWeight: 600, '& .MuiChip-icon': { color: '#F59E0B', fontSize: 14 } }} />
            <Chip label="AI Powered" size="small" icon={<AutoAwesomeIcon />} sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#818CF8', fontWeight: 600, '& .MuiChip-icon': { color: '#818CF8', fontSize: 14 } }} />
          </Box>
        </Box>

        <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
          {messages.map(msg => <MessageBubble key={msg.id} msg={msg} onCopy={handleCopy} />)}
          {isTyping && (
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', mb: 2 }}>
              <Avatar sx={{ width: 34, height: 34, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', flexShrink: 0 }}><SmartToyIcon sx={{ fontSize: 18 }} /></Avatar>
              <Box sx={{ p: 1.5, borderRadius: '4px 16px 16px 16px', background: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <TypingIndicator />
              </Box>
            </Box>
          )}
          <div ref={messagesEndRef} />
        </Box>

        {/* Mobile quick prompts */}
        <Box sx={{ display: { xs: 'flex', lg: 'none' }, gap: 1, px: 2, pb: 1, overflowX: 'auto' }}>
          {suggestedPrompts.slice(0, 3).map((p, i) => (
            <Chip key={i} label={p.text} size="small" onClick={() => handleSend(p.text)} sx={{ flexShrink: 0, cursor: 'pointer', bgcolor: 'rgba(99,102,241,0.08)', color: '#818CF8', fontWeight: 500, fontSize: 11, '&:hover': { bgcolor: 'rgba(99,102,241,0.15)' } }} />
          ))}
        </Box>

        <Box sx={{ p: 2, borderTop: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}`, display: 'flex', gap: 1.5, alignItems: 'flex-end' }}>
          <TextField fullWidth multiline maxRows={4} placeholder="GST query poochho, ya ITR ke baare mein puchho... (Hindi/English dono chalega)" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }} variant="outlined" size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3, fontSize: 14, '&.Mui-focused fieldset': { borderColor: '#6366F1' } } }} />
          <IconButton onClick={() => handleSend()} disabled={!input.trim() || isTyping} sx={{ width: 44, height: 44, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', color: '#fff', borderRadius: 2, flexShrink: 0, '&:hover': { background: 'linear-gradient(135deg,#4F46E5,#7C3AED)', transform: 'scale(1.05)' }, '&.Mui-disabled': { background: 'rgba(99,102,241,0.2)', color: 'rgba(255,255,255,0.4)' }, transition: 'all 0.2s ease' }}>
            {isTyping ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : <SendIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        </Box>
      </Card>
    </Box>
  );
};
export default AIAssistantPage;
