import React, { useState } from 'react';
import {
  Box, Container, Typography, Button, Grid, Card, Chip, Avatar,
  Accordion, AccordionSummary, AccordionDetails, TextField, IconButton,
  Drawer, List, ListItem, ListItemText, Divider, AppBar, Toolbar, useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import StarIcon from '@mui/icons-material/Star';
import SpeedIcon from '@mui/icons-material/Speed';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SecurityIcon from '@mui/icons-material/Security';
import SupportIcon from '@mui/icons-material/Support';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

const services = [
  { icon: '📋', title: 'GST Filing', desc: 'GSTR-1, GSTR-3B, GSTR-9 filing with auto-reconciliation and penalty tracking', color: '#6366F1' },
  { icon: '📄', title: 'ITR Filing', desc: 'ITR-1 to ITR-7, capital gains computation, advance tax calculations', color: '#06B6D4' },
  { icon: '🏢', title: 'Company Registration', desc: 'Private Limited, LLP, OPC, Partnership firm registration end-to-end', color: '#10B981' },
  { icon: '📊', title: 'TDS Compliance', desc: 'TDS filing, Form 16/16A generation, challan management', color: '#F59E0B' },
  { icon: '📈', title: 'Accounting', desc: 'Bookkeeping, P&L, balance sheet, financial reporting automation', color: '#8B5CF6' },
  { icon: '⚖️', title: 'Tax Audit', desc: 'Tax audit support, Form 3CD preparation, compliance assistance', color: '#EF4444' },
];

const plans = [
  {
    name: 'Starter CA Plan',
    price: '₹499',
    period: '/month',
    desc: 'Minimum-cost launch plan for individual CAs',
    color: '#10B981',
    features: ['Up to 10 clients', '1 CA admin', 'Client & Lead Client management', 'PAN, Aadhaar, GST document upload', 'ITR, GST, TDS, Bookkeeping, Audit tracker', 'WhatsApp Web reminders', 'Razorpay payment links', '100 AI answers/month', '100 OCR pages/month'],
    popular: true,
  },
  {
    name: 'Starter Yearly',
    price: '₹4,999',
    period: '/year',
    desc: 'Best low-cost yearly plan for first CA users',
    color: '#6366F1',
    features: ['Everything in Starter CA Plan', 'Save compared to monthly billing', '500 MB document storage', 'Usage dashboard', 'Subscription status tracking', 'Basic reports', 'Email support'],
    popular: false,
  },
  {
    name: 'Growth CA Plan',
    price: '₹999',
    period: '/month',
    desc: 'Upgrade after product is stable and client count grows',
    color: '#06B6D4',
    features: ['Up to 50 clients', '1 CA admin + 1 staff user', '1 GB document storage', '500 WhatsApp reminders/month', '300 AI answers/month', '300 OCR pages/month', 'Payment dashboard', 'Priority support'],
    popular: false,
  },
];

const testimonials = [
  { name: 'CA Suresh Gupta', firm: 'Gupta & Associates, Mumbai', rating: 5, text: 'TaxFlow AI has transformed our practice. We now handle 3x more clients with the same team. The WhatsApp automation alone saves us 4 hours daily.' },
  { name: 'CA Priya Nambiar', firm: 'Nambiar Tax Consultants, Bangalore', rating: 5, text: 'The AI assistant is incredible. It answers client queries instantly and the GST deadline tracker has eliminated all late filings. Worth every rupee!' },
  { name: 'CA Rohit Agarwal', firm: 'Agarwal & Co., Delhi', rating: 5, text: 'Switching from our old software was the best decision. The CRM + billing integration is seamless. Our team productivity increased by 60%.' },
];

const faqs = [
  { q: 'Is TaxFlow AI compliant with Indian tax laws?', a: 'Yes, TaxFlow AI is fully compliant with Indian tax regulations including GST, Income Tax, and MCA requirements. We update our system within 24 hours of any regulatory changes.' },
  { q: 'Can I import my existing client data?', a: 'Absolutely! We support bulk import via Excel/CSV from Tally, Busy, and other accounting software. Our onboarding team helps with migration at no additional cost.' },
  { q: 'Is the data secure and backed up?', a: 'We use bank-grade 256-bit AES encryption. All data is stored on Indian servers (Mumbai), backed up every 6 hours, and compliant with IT Act 2000.' },
  { q: 'How does the WhatsApp automation work?', a: 'We use the official WhatsApp Business API. You create message templates (pre-approved by Meta), and our system automatically triggers reminders based on filing deadlines.' },
  { q: 'Do you offer a free trial?', a: 'Yes! All plans come with a 14-day free trial with full access. No credit card required. You can also book a live demo with our product specialist.' },
];

const LandingPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [mobileMenu, setMobileMenu] = useState(false);

  const handleGetStarted = () => {
    
    navigate('/app/dashboard');
  };

  return (
    <Box sx={{ bgcolor: '#0A0F1E', color: '#F1F5F9', fontFamily: "'Outfit', sans-serif", minHeight: '100vh' }}>
      {/* Navbar */}
      <AppBar position="sticky" elevation={0} sx={{ background: 'rgba(10,15,30,0.85)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(241,245,249,0.06)' }}>
        <Toolbar sx={{ maxWidth: 1200, width: '100%', mx: 'auto', px: { xs: 2, md: 3 }, gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1 }}>
            <Box sx={{ width: 36, height: 36, borderRadius: 2, background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 18 }}>T</Typography>
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#F1F5F9' }}>TaxFlow <span style={{ color: '#818CF8' }}>AI</span></Typography>
          </Box>

          {!isMobile && (
            <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
              {['Features', 'Pricing', 'Blog', 'Contact'].map(l => (
                <Typography key={l} sx={{ fontSize: 14, fontWeight: 500, color: '#94A3B8', cursor: 'pointer', '&:hover': { color: '#F1F5F9' }, transition: 'color 0.2s' }}>{l}</Typography>
              ))}
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <Button onClick={() => navigate('/login')} sx={{ color: '#94A3B8', fontSize: 14, fontWeight: 600 }}>Login</Button>
            {!isMobile && (
              <Button variant="contained" onClick={handleGetStarted} sx={{ fontWeight: 700, px: 2.5 }}>Try Free</Button>
            )}
            {isMobile && <IconButton sx={{ color: '#94A3B8' }} onClick={() => setMobileMenu(true)}><MenuIcon /></IconButton>}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer anchor="right" open={mobileMenu} onClose={() => setMobileMenu(false)} PaperProps={{ sx: { width: 280, bgcolor: '#111827' } }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
          <IconButton onClick={() => setMobileMenu(false)} sx={{ color: '#94A3B8' }}><CloseIcon /></IconButton>
        </Box>
        <List sx={{ px: 2 }}>
          {['Features', 'Pricing', 'Blog', 'Contact'].map(l => (
            <ListItem key={l} sx={{ borderRadius: 2, cursor: 'pointer', '&:hover': { bgcolor: 'rgba(241,245,249,0.05)' } }}>
              <ListItemText primary={l} primaryTypographyProps={{ fontSize: 15, fontWeight: 500, color: '#94A3B8' }} />
            </ListItem>
          ))}
          <Divider sx={{ my: 1, borderColor: 'rgba(241,245,249,0.08)' }} />
          <ListItem><Button fullWidth variant="contained" onClick={handleGetStarted} sx={{ fontWeight: 700 }}>Start Free Trial</Button></ListItem>
        </List>
      </Drawer>

      {/* Hero Section */}
      <Box sx={{
        pt: { xs: 10, md: 16 }, pb: { xs: 10, md: 16 }, px: 2, textAlign: 'center',
        background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.15) 0%, transparent 60%)',
        position: 'relative', overflow: 'hidden',
      }}>
        <Box sx={{ position: 'absolute', top: '20%', left: '10%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.08), transparent)', pointerEvents: 'none' }} />
        <Box sx={{ position: 'absolute', top: '30%', right: '10%', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.06), transparent)', pointerEvents: 'none' }} />

        <Box sx={{ maxWidth: 800, mx: 'auto' }}>
          <Chip
            label="🚀 India's #1 Tax Automation Platform"
            sx={{ mb: 3, bgcolor: 'rgba(99,102,241,0.1)', color: '#818CF8', border: '1px solid rgba(99,102,241,0.2)', fontWeight: 600, fontSize: 13, py: 2.5 }}
          />
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: 36, sm: 52, md: 68 }, fontWeight: 800, lineHeight: 1.1, mb: 3,
              fontFamily: "'Fraunces', serif",
              background: 'linear-gradient(135deg, #F1F5F9 30%, #818CF8 70%, #06B6D4 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}
          >
            Tax Compliance<br />Made Effortless
          </Typography>
          <Typography sx={{ fontSize: { xs: 16, md: 20 }, color: '#94A3B8', mb: 5, lineHeight: 1.7, maxWidth: 600, mx: 'auto' }}>
            Automate GST filing, ITR processing, client reminders and billing for your CA firm. Serve 3x more clients with AI-powered workflows.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button variant="contained" size="large" onClick={handleGetStarted} endIcon={<ArrowForwardIcon />} sx={{ px: 4, py: 1.75, fontSize: 16, fontWeight: 700 }}>
              Start Free Trial
            </Button>
            <Button variant="outlined" size="large" onClick={() => navigate('/login')} sx={{ px: 4, py: 1.75, fontSize: 16, fontWeight: 600, borderColor: 'rgba(241,245,249,0.2)', color: '#F1F5F9', '&:hover': { borderColor: '#818CF8', bgcolor: 'rgba(99,102,241,0.08)' } }}>
              View Demo
            </Button>
          </Box>
          <Typography sx={{ mt: 2.5, fontSize: 13, color: '#475569' }}>Starter plan from ₹499/month · 10-client MVP · Upgrade anytime</Typography>
        </Box>

        {/* Stats Bar */}
        <Box sx={{ mt: 10, display: 'flex', justifyContent: 'center', gap: { xs: 3, md: 8 }, flexWrap: 'wrap' }}>
          {[
            { value: '10', label: 'MVP Client Limit' },
            { value: '₹499', label: 'Starting Monthly' },
            { value: '₹4,999', label: 'Starter Yearly' },
            { value: 'Low Cost', label: 'SaaS Launch' },
          ].map(s => (
            <Box key={s.label} sx={{ textAlign: 'center' }}>
              <Typography sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 800, color: '#818CF8', fontFamily: "'Outfit', sans-serif" }}>{s.value}</Typography>
              <Typography sx={{ fontSize: 14, color: '#475569', fontWeight: 500 }}>{s.label}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Services */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Box sx={{ textAlign: 'center', mb: 7 }}>
          <Chip label="OUR SERVICES" sx={{ mb: 2, bgcolor: 'rgba(6,182,212,0.1)', color: '#22D3EE', border: '1px solid rgba(6,182,212,0.2)', fontWeight: 700, fontSize: 11, letterSpacing: '0.08em', fontFamily: "'JetBrains Mono', monospace" }} />
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 44 }, fontWeight: 800, fontFamily: "'Fraunces', serif", mb: 1.5 }}>
            Everything your firm needs
          </Typography>
          <Typography sx={{ fontSize: 18, color: '#64748B', maxWidth: 560, mx: 'auto' }}>
            From GST to ITR, we handle it all — so you can focus on advising your clients
          </Typography>
        </Box>
        <Grid container spacing={3}>
          {services.map((s, i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Card sx={{
                p: 3, height: '100%', bgcolor: 'rgba(17,24,39,0.6)', border: '1px solid rgba(241,245,249,0.06)',
                backdropFilter: 'blur(12px)', transition: 'all 0.3s ease', cursor: 'pointer',
                '&:hover': { transform: 'translateY(-6px)', borderColor: s.color + '40', boxShadow: `0 20px 40px rgba(0,0,0,0.3)` },
                borderRadius: 3,
              }}>
                <Typography sx={{ fontSize: 36, mb: 2 }}>{s.icon}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 1, color: '#F1F5F9' }}>{s.title}</Typography>
                <Typography sx={{ fontSize: 14, color: '#64748B', lineHeight: 1.6 }}>{s.desc}</Typography>
                <Box sx={{ mt: 2.5, display: 'flex', alignItems: 'center', gap: 0.5, color: s.color, fontSize: 13, fontWeight: 600, cursor: 'pointer', '&:hover': { gap: 1 }, transition: 'all 0.2s' }}>
                  Learn more <ArrowForwardIcon sx={{ fontSize: 16 }} />
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Features highlight */}
      <Box sx={{ py: { xs: 8, md: 12 }, background: 'rgba(17,24,39,0.5)', borderTop: '1px solid rgba(241,245,249,0.06)', borderBottom: '1px solid rgba(241,245,249,0.06)' }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Chip label="WHY TAXFLOW AI" sx={{ mb: 2, bgcolor: 'rgba(99,102,241,0.1)', color: '#818CF8', fontWeight: 700, fontSize: 11, letterSpacing: '0.08em', fontFamily: "'JetBrains Mono', monospace" }} />
              <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 40 }, fontWeight: 800, fontFamily: "'Fraunces', serif", mb: 2, lineHeight: 1.2 }}>
                Built for Indian CA firms, by tax experts
              </Typography>
              <Typography sx={{ fontSize: 16, color: '#64748B', mb: 4, lineHeight: 1.7 }}>
                We understand the unique challenges of Indian tax compliance. Our platform is built with deep domain knowledge of GST laws, income tax regulations, and MCA requirements.
              </Typography>
              {[
                { icon: <SpeedIcon sx={{ color: '#6366F1' }} />, title: 'File 10x Faster', desc: 'Auto-populate data from previous filings, reducing manual entry by 80%' },
                { icon: <AutoAwesomeIcon sx={{ color: '#F59E0B' }} />, title: 'AI-Powered Insights', desc: 'Proactive alerts for deadlines, anomalies, and optimization opportunities' },
                { icon: <SecurityIcon sx={{ color: '#10B981' }} />, title: 'Bank-Grade Security', desc: '256-bit encryption, Indian data residency, ISO 27001 certified' },
                { icon: <SupportIcon sx={{ color: '#06B6D4' }} />, title: '24/7 Expert Support', desc: 'Dedicated CA support team available via chat, call, and WhatsApp' },
              ].map((f, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 2, mb: 2.5 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: 'rgba(241,245,249,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{f.icon}</Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 0.25 }}>{f.title}</Typography>
                    <Typography sx={{ fontSize: 13, color: '#64748B' }}>{f.desc}</Typography>
                  </Box>
                </Box>
              ))}
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{
                p: 3, borderRadius: 4, background: 'rgba(17,24,39,0.8)', border: '1px solid rgba(241,245,249,0.08)',
                backdropFilter: 'blur(12px)',
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#EF4444' }} />
                  <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#F59E0B' }} />
                  <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#10B981' }} />
                  <Typography sx={{ fontSize: 12, color: '#475569', ml: 1, fontFamily: "'JetBrains Mono', monospace" }}>dashboard.taxflow.ai</Typography>
                </Box>
                <Box sx={{ borderRadius: 2, overflow: 'hidden', bgcolor: 'rgba(10,15,30,0.8)', p: 2 }}>
                  {[
                    { label: 'GST Filings This Month', value: '42 / 48', pct: 87, color: '#6366F1' },
                    { label: 'Revenue Collected', value: '₹3.8L / ₹4.2L', pct: 90, color: '#10B981' },
                    { label: 'Clients Onboarded', value: '284 / 300', pct: 94, color: '#06B6D4' },
                    { label: 'Reminders Sent', value: '1,247 / 1,300', pct: 95, color: '#F59E0B' },
                  ].map(m => (
                    <Box key={m.label} sx={{ mb: 2.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                        <Typography sx={{ fontSize: 12, color: '#64748B' }}>{m.label}</Typography>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, color: m.color, fontFamily: "'JetBrains Mono', monospace" }}>{m.value}</Typography>
                      </Box>
                      <Box sx={{ height: 6, borderRadius: 3, bgcolor: 'rgba(241,245,249,0.06)', overflow: 'hidden' }}>
                        <Box sx={{ height: '100%', width: `${m.pct}%`, bgcolor: m.color, borderRadius: 3 }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Pricing */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Box sx={{ textAlign: 'center', mb: 7 }}>
          <Chip label="PRICING" sx={{ mb: 2, bgcolor: 'rgba(16,185,129,0.1)', color: '#34D399', border: '1px solid rgba(16,185,129,0.2)', fontWeight: 700, fontSize: 11, letterSpacing: '0.08em', fontFamily: "'JetBrains Mono', monospace" }} />
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 44 }, fontWeight: 800, fontFamily: "'Fraunces', serif", mb: 1.5 }}>Simple, transparent pricing</Typography>
          <Typography sx={{ fontSize: 18, color: '#64748B' }}>No hidden fees. Cancel anytime.</Typography>
        </Box>
        <Grid container spacing={3} alignItems="flex-start">
          {plans.map((plan, i) => (
            <Grid item xs={12} md={4} key={i}>
              <Card sx={{
                p: 3.5, bgcolor: plan.popular ? 'rgba(99,102,241,0.08)' : 'rgba(17,24,39,0.6)',
                border: plan.popular ? '2px solid rgba(99,102,241,0.4)' : '1px solid rgba(241,245,249,0.06)',
                borderRadius: 3, position: 'relative', transition: 'all 0.3s ease',
                '&:hover': { transform: 'translateY(-4px)', boxShadow: `0 24px 48px rgba(0,0,0,0.3)` },
              }}>
                {plan.popular && (
                  <Chip label="Most Popular" size="small" sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', bgcolor: '#6366F1', color: '#fff', fontWeight: 700, px: 1 }} />
                )}
                <Typography sx={{ fontSize: 11, fontWeight: 700, color: plan.color, letterSpacing: '0.1em', fontFamily: "'JetBrains Mono', monospace", mb: 0.75 }}>{plan.name.toUpperCase()}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5, mb: 0.5 }}>
                  <Typography sx={{ fontSize: 40, fontWeight: 800, color: '#F1F5F9', fontFamily: "'Outfit', sans-serif", lineHeight: 1 }}>{plan.price}</Typography>
                  <Typography sx={{ fontSize: 14, color: '#64748B', pb: 0.75 }}>{plan.period}</Typography>
                </Box>
                <Typography sx={{ fontSize: 14, color: '#64748B', mb: 3 }}>{plan.desc}</Typography>
                <Button variant={plan.popular ? 'contained' : 'outlined'} fullWidth size="large" onClick={handleGetStarted}
                  sx={{ mb: 3, fontWeight: 700, borderColor: plan.popular ? undefined : plan.color + '40', color: plan.popular ? undefined : plan.color, '&:hover': plan.popular ? {} : { borderColor: plan.color, bgcolor: `${plan.color}10` } }}>
                  Get Started Free
                </Button>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {plan.features.map((f, j) => (
                    <Box key={j} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <CheckCircleIcon sx={{ fontSize: 16, color: plan.color, flexShrink: 0 }} />
                      <Typography sx={{ fontSize: 14, color: '#94A3B8' }}>{f}</Typography>
                    </Box>
                  ))}
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Testimonials */}
      <Box sx={{ py: { xs: 8, md: 12 }, background: 'rgba(17,24,39,0.4)', borderTop: '1px solid rgba(241,245,249,0.06)' }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 7 }}>
            <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 44 }, fontWeight: 800, fontFamily: "'Fraunces', serif", mb: 1.5 }}>Loved by CA professionals</Typography>
            <Typography sx={{ fontSize: 18, color: '#64748B' }}>Join 5,000+ firms already using TaxFlow AI</Typography>
          </Box>
          <Grid container spacing={3}>
            {testimonials.map((t, i) => (
              <Grid item xs={12} md={4} key={i}>
                <Card sx={{ p: 3, bgcolor: 'rgba(17,24,39,0.6)', border: '1px solid rgba(241,245,249,0.06)', borderRadius: 3, height: '100%' }}>
                  <Box sx={{ display: 'flex', gap: 0.5, mb: 2 }}>
                    {Array(t.rating).fill(0).map((_, j) => <StarIcon key={j} sx={{ fontSize: 18, color: '#F59E0B' }} />)}
                  </Box>
                  <Typography sx={{ fontSize: 15, color: '#CBD5E1', lineHeight: 1.7, mb: 2.5, fontStyle: 'italic' }}>{`“${t.text}”`}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ width: 42, height: 42, bgcolor: '#6366F1', fontWeight: 700 }}>{t.name.split(' ').slice(-1)[0][0]}</Avatar>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, color: '#F1F5F9' }}>{t.name}</Typography>
                      <Typography sx={{ fontSize: 12, color: '#64748B' }}>{t.firm}</Typography>
                    </Box>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* FAQ */}
      <Container maxWidth="md" sx={{ py: { xs: 8, md: 12 } }}>
        <Box sx={{ textAlign: 'center', mb: 7 }}>
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 44 }, fontWeight: 800, fontFamily: "'Fraunces', serif", mb: 1.5 }}>Frequently Asked Questions</Typography>
        </Box>
        {faqs.map((faq, i) => (
          <Accordion key={i} sx={{ bgcolor: 'rgba(17,24,39,0.6)', border: '1px solid rgba(241,245,249,0.06)', mb: 1.5, borderRadius: '12px !important', '&:before': { display: 'none' }, '&.Mui-expanded': { borderColor: 'rgba(99,102,241,0.3)' } }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#94A3B8' }} />} sx={{ px: 3, py: 1 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 15, color: '#F1F5F9' }}>{faq.q}</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 3, pb: 2.5 }}>
              <Typography sx={{ fontSize: 14, color: '#64748B', lineHeight: 1.7 }}>{faq.a}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Container>

      {/* CTA */}
      <Box sx={{ py: { xs: 10, md: 16 }, textAlign: 'center', background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(6,182,212,0.08) 100%)', borderTop: '1px solid rgba(241,245,249,0.06)' }}>
        <Container maxWidth="md">
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 48 }, fontWeight: 800, fontFamily: "'Fraunces', serif", mb: 2 }}>
            Ready to transform your practice?
          </Typography>
          <Typography sx={{ fontSize: 18, color: '#64748B', mb: 5 }}>Start with the Starter CA Plan for 10 clients. Build your CA workflow first, then upgrade as usage grows.</Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button variant="contained" size="large" onClick={handleGetStarted} sx={{ px: 5, py: 2, fontSize: 16, fontWeight: 700 }}>Start Free Trial</Button>
            <Button variant="outlined" size="large" startIcon={<WhatsAppIcon sx={{ color: '#25D366' }} />} sx={{ px: 4, py: 2, fontSize: 15, fontWeight: 600, borderColor: 'rgba(37,211,102,0.3)', color: '#F1F5F9', '&:hover': { borderColor: '#25D366', bgcolor: 'rgba(37,211,102,0.06)' } }}>
              WhatsApp Us
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ py: 4, borderTop: '1px solid rgba(241,245,249,0.06)', textAlign: 'center' }}>
        <Typography sx={{ fontSize: 13, color: '#475569' }}>
          © 2024 TaxFlow AI. All rights reserved. | Built with ❤️ in India | GSTIN: 27AABCT1234Z1Z0
        </Typography>
      </Box>
    </Box>
  );
};

export default LandingPage;
