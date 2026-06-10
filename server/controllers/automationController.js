const AutomationRule = require('../models/AutomationRule');
const { getAutomationOverview, runDailyAutomation, createComplianceForAllClients } = require('../services/automationService');

const ok = (res, data, message = 'success') => res.json({ success: true, message, data });

exports.getOverview = async (req, res, next) => { try { ok(res, await getAutomationOverview()); } catch (e) { next(e); } };
exports.runNow = async (req, res, next) => { try { ok(res, await runDailyAutomation(), 'Automation executed'); } catch (e) { next(e); } };
exports.generateCompliance = async (req, res, next) => { try { ok(res, await createComplianceForAllClients(), 'Compliance calendar generated'); } catch (e) { next(e); } };
exports.createRule = async (req, res, next) => { try { ok(res, await AutomationRule.create(req.body), 'Automation rule created'); } catch (e) { next(e); } };
exports.updateRule = async (req, res, next) => { try { ok(res, await AutomationRule.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }), 'Automation rule updated'); } catch (e) { next(e); } };
exports.deleteRule = async (req, res, next) => { try { await AutomationRule.findByIdAndDelete(req.params.id); ok(res, null, 'Automation rule deleted'); } catch (e) { next(e); } };
