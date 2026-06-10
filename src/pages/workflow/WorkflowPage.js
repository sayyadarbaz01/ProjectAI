import React, { useEffect, useMemo, useState } from 'react';
import { Box, Grid, Card, Typography, Chip, Button, IconButton, CircularProgress } from '@mui/material';
import { useDispatch } from 'react-redux';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { automationAPI } from '@/services/api';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import AddIcon from '@mui/icons-material/Add';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import StatCard from '@/components/common/StatCard';
import styles from './WorkflowPage.module.css';

const statusOrder = ['pending', 'docs_pending', 'processing', 'review', 'filed', 'completed', 'overdue'];
const statusColor = { pending: '#F59E0B', docs_pending: '#F59E0B', processing: '#6366F1', review: '#06B6D4', filed: '#10B981', completed: '#10B981', overdue: '#EF4444' };
const getStatusClass = () => styles.colorBlue;
const getWorkflowActionClass = (active) => active ? styles.chipRunning : styles.chipPaused;

const WorkflowPage = () => {
  const dispatch = useDispatch();
  const [overview, setOverview] = useState({ rules: [], logs: [], calendar: [], stats: [] });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setOverview(await automationAPI.overview());
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Workflow overview load failed.', severity: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rules = overview.rules || [];
  const calendar = overview.calendar || [];
  const logs = overview.logs || [];
  const activeCount = rules.filter((rule) => rule.enabled).length;
  const successCount = logs.filter((log) => log.status === 'success').length;
  const successRateOverall = logs.length ? Math.round((successCount / logs.length) * 100) : 100;

  const statusSteps = useMemo(() => statusOrder
    .map((status) => ({ label: status.replace('_', ' '), color: statusColor[status] || '#6366F1', count: calendar.filter((item) => item.status === status).length }))
    .filter((step) => step.count > 0), [calendar]);

  const toggleWorkflow = async (rule) => {
    try {
      const updated = await automationAPI.updateRule(rule._id, { enabled: !rule.enabled });
      setOverview((prev) => ({ ...prev, rules: prev.rules.map((item) => item._id === updated._id ? updated : item) }));
      dispatch(showSnackbar({ message: `${rule.name} ${rule.enabled ? 'paused' : 'activated'}`, severity: rule.enabled ? 'warning' : 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Workflow update failed.', severity: 'error' }));
    }
  };

  const createWorkflow = async () => {
    const name = window.prompt('Workflow/rule name', 'New payment follow-up workflow');
    if (!name) return;
    try {
      await automationAPI.createRule({
        name,
        triggerType: 'PAYMENT_OVERDUE',
        actionType: 'SEND_PAYMENT_FOLLOWUP',
        appliesTo: ['PAYMENT'],
        channel: 'whatsapp',
        enabled: true,
        template: 'Hi {{client}}, your invoice {{invoiceNumber}} is pending. Please complete payment.',
      });
      await load();
      dispatch(showSnackbar({ message: 'Workflow rule created in MongoDB.', severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Workflow creation failed.', severity: 'error' }));
    }
  };

  const runNow = async () => {
    try {
      await automationAPI.runNow();
      await load();
      dispatch(showSnackbar({ message: 'Automation engine executed. Logs and cards refreshed.', severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Automation run failed.', severity: 'error' }));
    }
  };

  return (
    <Box className={styles.root}>
      <Box className={styles.header}>
        <Box className={styles.headerInfo}>
          <Box className={styles.titleIcon}><AutorenewIcon className={styles.iconWhite} /></Box>
          <Box className={styles.titleGroup}>
            <Typography variant="h5" className={styles.pageTitle}>Workflow Automation</Typography>
            <Typography className={styles.pageSubtitle}>Live MongoDB automation rules, compliance pipeline, and run logs.</Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<PlayArrowIcon />} onClick={runNow}>Run Now</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={createWorkflow}>New Workflow</Button>
        </Box>
      </Box>

      <Grid container spacing={2} className={styles.statsGrid}>
        <Grid item xs={6} sm={3}><StatCard title="Active Workflows" value={activeCount} icon={PlayArrowIcon} color="#10B981" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Total Runs" value={logs.length} icon={AutorenewIcon} color="#6366F1" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Success Rate" value={`${successRateOverall}%`} icon={CheckCircleIcon} color="#06B6D4" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Compliance Items" value={calendar.length} icon={AutorenewIcon} color="#F59E0B" loading={loading} /></Grid>
      </Grid>

      <Card className={styles.pipelineCard}>
        <Typography className={styles.pipelineTitle}>Live Compliance Status Pipeline</Typography>
        <Typography className={styles.pipelineText}>Built from ComplianceCalendar records generated by the automation engine.</Typography>
        {loading ? <CircularProgress /> : <Box className={styles.statusSteps}>
          {(statusSteps.length ? statusSteps : [{ label: 'No live records', color: '#94A3B8', count: 0 }]).map((step, index, arr) => (
            <React.Fragment key={step.label}>
              <Box className={`${styles.statusStep} ${getStatusClass(step.color)}`}>
                <Typography className={styles.statusCount} style={{ color: step.color }}>{step.count}</Typography>
                <Typography className={styles.statusLabel}>{step.label}</Typography>
                <Box className={styles.statusBar}><Box className={styles.statusFill} style={{ '--fill-width': `${calendar.length ? (step.count / calendar.length) * 100 : 0}%` }} /></Box>
              </Box>
              {index < arr.length - 1 && <ArrowForwardIcon className={styles.arrowIcon} />}
            </React.Fragment>
          ))}
        </Box>}
      </Card>

      <Grid container spacing={2.5} className={styles.workflowGrid}>
        {rules.map((rule) => (
          <Grid item xs={12} md={6} key={rule._id}>
            <Card className={`${styles.workflowCard} ${getStatusClass()} ${rule.enabled ? '' : styles.inactiveCard}`}>
              <Box className={styles.workflowCardHeader}>
                <Box className={styles.workflowCardHeaderLeft}>
                  <Box className={styles.workflowCardIcon} style={{ backgroundColor: '#6366F115' }}><AutorenewIcon style={{ color: '#6366F1', fontSize: 22 }} /></Box>
                  <Box>
                    <Typography className={styles.workflowCardTitle}>{rule.name}</Typography>
                    <Chip label={rule.enabled ? 'Running' : 'Paused'} size="small" className={`${styles.workflowChip} ${getWorkflowActionClass(rule.enabled)}`} />
                  </Box>
                </Box>
                <IconButton size="small" onClick={() => toggleWorkflow(rule)} style={{ color: rule.enabled ? '#EF4444' : '#10B981', border: `1px solid ${rule.enabled ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)'}` }}>
                  {rule.enabled ? <PauseIcon style={{ fontSize: 16 }} /> : <PlayArrowIcon style={{ fontSize: 16 }} />}
                </IconButton>
              </Box>
              <Typography className={styles.workflowDesc}>{rule.triggerType} → {rule.actionType}</Typography>
              <Box className={styles.workflowFooter}>
                <Box className={styles.workflowFooterLeft}>
                  <Box className={styles.workflowFooterBlock}><Typography className={styles.workflowFooterLabel}>CHANNEL</Typography><Typography className={styles.workflowFooterValue}>{rule.channel}</Typography></Box>
                  <Box className={styles.workflowFooterBlock}><Typography className={styles.workflowFooterLabel}>DAYS</Typography><Typography className={styles.workflowFooterValue}>{rule.daysBeforeDue ?? '-'}</Typography></Box>
                </Box>
                <Box className={styles.workflowFooterRight}><Typography className={styles.workflowFooterLabel}>APPLIES TO</Typography><Typography className={styles.pipelineText} style={{ textAlign: 'right' }}>{(rule.appliesTo || []).join(', ') || '-'}</Typography></Box>
              </Box>
            </Card>
          </Grid>
        ))}
        {!loading && !rules.length && <Grid item xs={12}><Typography color="text.secondary">No workflow rules found. Click New Workflow or Run Now to initialize default rules.</Typography></Grid>}
      </Grid>
    </Box>
  );
};

export default WorkflowPage;
