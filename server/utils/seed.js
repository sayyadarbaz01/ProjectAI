/**
 * Seed script — populates MongoDB with demo data.
 * Run from inside the server/ folder:
 *   node utils/seed.js
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

const User       = require('../models/User');
const Client     = require('../models/Client');
const Lead       = require('../models/Lead');
const ITRFiling  = require('../models/ITRFiling');
const GSTFiling  = require('../models/GSTFiling');
const Document   = require('../models/Document');
const Invoice    = require('../models/Invoice');
const Reminder   = require('../models/Reminder');
const { WhatsAppMessage, WATemplate } = require('../models/WhatsApp');

const seed = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri || uri === 'your_mongodb_connection_string') {
    console.error('\n❌  MONGO_URI is not set in server/.env');
    console.error('   Copy server/.env.example → server/.env and set your URI.\n');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('✅ Connected to MongoDB');

  // Clear all collections
  await Promise.all([
    User.deleteMany(), Client.deleteMany(), Lead.deleteMany(),
    ITRFiling.deleteMany(), GSTFiling.deleteMany(), Document.deleteMany(),
    Invoice.deleteMany(), Reminder.deleteMany(),
    WhatsAppMessage.deleteMany(), WATemplate.deleteMany(),
  ]);
  console.log('🗑  Cleared existing data');

  // Users
  const users = await User.create([
    { name: 'Arjun Sharma',  email: 'arjun@taxflow.ai',  password: 'password123', role: 'Admin',      plan: 'Enterprise' },
    { name: 'Priya Mehta',   email: 'priya@taxflow.ai',  password: 'password123', role: 'Manager',    plan: 'Pro'        },
    { name: 'Rahul Verma',   email: 'rahul@taxflow.ai',  password: 'password123', role: 'Accountant', plan: 'Basic', status: 'inactive' },
    { name: 'Sunita Patel',  email: 'sunita@taxflow.ai', password: 'password123', role: 'CA',         plan: 'Enterprise' },
    { name: 'Vikram Nair',   email: 'vikram@taxflow.ai', password: 'password123', role: 'Consultant', plan: 'Pro'        },
  ]);
  console.log(`✅ Created ${users.length} users`);

  // Clients
  const clients = await Client.create([
    { name: 'Ravi Kumar',       company: 'Kumar Industries',   email: 'ravi@kumar.in',       phone: '+91 98765 11111', status: 'active',   gstNumber: '27AABCU9603R1ZX', panNumber: 'AABCU9603R', services: ['GST Filing','ITR Filing'],                        totalRevenue: 85000,  lastFiled: '2024-10-15', nextDue: '2024-12-20', assignee: 'Sunita Patel', businessType: 'Proprietorship', pendingFees: 5000  },
    { name: 'Lakshmi Devi',     company: 'Devi Textiles',      email: 'lakshmi@textiles.in', phone: '+91 87654 22222', status: 'active',   gstNumber: '29AADCF2598R1ZM', panNumber: 'AADCF2598R', services: ['GST Filing'],                                     totalRevenue: 45000,  lastFiled: '2024-10-20', nextDue: '2024-12-15', assignee: 'Priya Mehta',  businessType: 'Partnership',    pendingFees: 0     },
    { name: 'Harish Patel',     company: 'Patel Group',        email: 'harish@patel.in',     phone: '+91 76543 33333', status: 'inactive', gstNumber: '24AABCP7892R1ZK', panNumber: 'AABCP7892R', services: ['Company Registration','ITR Filing'],              totalRevenue: 120000, lastFiled: '2024-09-30', nextDue: '2024-12-31', assignee: 'Arjun Sharma', businessType: 'Pvt Ltd',        pendingFees: 15000 },
    { name: 'Sneha Sharma',     company: 'Sharma Consultants', email: 'sneha@sharma.in',     phone: '+91 65432 44444', status: 'active',   gstNumber: '07AAECS8529Q1ZL', panNumber: 'AAECS8529Q', services: ['GST Filing','ITR Filing','Company Registration'], totalRevenue: 200000, lastFiled: '2024-11-01', nextDue: '2024-12-10', assignee: 'Sunita Patel', businessType: 'LLP',            pendingFees: 0     },
    { name: 'Arvind Bose',      company: 'Bose Manufacturing', email: 'arvind@bose.in',      phone: '+91 54321 55555', status: 'active',   gstNumber: '19AABCB4567H1ZQ', panNumber: 'AABCB4567H', services: ['GST Filing'],                                     totalRevenue: 62000,  lastFiled: '2024-10-25', nextDue: '2024-12-18', assignee: 'Vikram Nair',  businessType: 'Proprietorship', pendingFees: 8000  },
    { name: 'Meera Joshi',      company: 'Joshi Enterprises',  email: 'meera@joshi.in',      phone: '+91 43210 66666', status: 'active',   gstNumber: '06AAECJ3412P1ZT', panNumber: 'AAECJ3412P', services: ['ITR Filing'],                                     totalRevenue: 35000,  lastFiled: '2024-08-15', nextDue: '2024-12-31', assignee: 'Rahul Verma',  businessType: 'Individual',     pendingFees: 3500  },
  ]);
  console.log(`✅ Created ${clients.length} clients`);

  // Leads
  await Lead.create([
    { name: 'Deepak Gupta',        company: 'Gupta Traders',    email: 'deepak@gupta.in',     phone: '+91 98765 43210', status: 'new',       service: 'GST Filing',           value: 15000, source: 'Website',    priority: 'high',   assignee: 'Priya Mehta'  },
    { name: 'Meena Krishnan',      company: 'MK Exports',       email: 'meena@mkexports.in',  phone: '+91 87654 32109', status: 'contacted', service: 'ITR Filing',           value: 8000,  source: 'Referral',   priority: 'medium', assignee: 'Arjun Sharma' },
    { name: 'Rajesh Agarwal',      company: 'Agarwal & Sons',   email: 'rajesh@agarwal.in',   phone: '+91 76543 21098', status: 'qualified', service: 'Company Registration', value: 25000, source: 'LinkedIn',   priority: 'high',   assignee: 'Sunita Patel' },
    { name: 'Kavitha Subramanian', company: 'Subramanian LLC',  email: 'kavitha@sub.in',      phone: '+91 65432 10987', status: 'proposal',  service: 'GST Filing',           value: 12000, source: 'Google',     priority: 'low',    assignee: 'Vikram Nair'  },
    { name: 'Sanjay Malhotra',     company: 'Malhotra Pvt Ltd', email: 'sanjay@malhotra.in',  phone: '+91 54321 09876', status: 'won',       service: 'ITR Filing',           value: 18000, source: 'Cold Email', priority: 'medium', assignee: 'Priya Mehta'  },
    { name: 'Ananya Reddy',        company: 'Reddy Tech',        email: 'ananya@reddytech.in', phone: '+91 43210 98765', status: 'lost',      service: 'Company Registration', value: 30000, source: 'Website',    priority: 'high',   assignee: 'Arjun Sharma' },
  ]);
  console.log('✅ Created 6 leads');

  // ITR Filings
  await ITRFiling.create([
    { clientId: clients[0]._id, client: 'Ravi Kumar',   ay: 'AY 2024-25', itrType: 'ITR-4', status: 'filed',        filedDate: '2024-07-25', dueDate: '2024-07-31', assignee: 'Sunita Patel', income: 850000,  taxPayable: 45000,  refund: null,  documents: ['Form16','BankStatement','26AS'], documentsReceived: true,  pendingFees: 0     },
    { clientId: clients[1]._id, client: 'Lakshmi Devi', ay: 'AY 2024-25', itrType: 'ITR-3', status: 'processing',   filedDate: '2024-09-30', dueDate: '2024-10-31', assignee: 'Priya Mehta',  income: 1200000, taxPayable: 98000,  refund: null,  documents: ['Form16','PnL','BalanceSheet'],   documentsReceived: true,  pendingFees: 5000  },
    { clientId: clients[2]._id, client: 'Harish Patel', ay: 'AY 2024-25', itrType: 'ITR-4', status: 'pending',      filedDate: null,         dueDate: '2024-12-31', assignee: 'Arjun Sharma', income: null,    taxPayable: null,   refund: null,  documents: [],                               documentsReceived: false, pendingFees: 15000 },
    { clientId: clients[3]._id, client: 'Sneha Sharma', ay: 'AY 2024-25', itrType: 'ITR-3', status: 'filed',        filedDate: '2024-07-15', dueDate: '2024-07-31', assignee: 'Sunita Patel', income: 3500000, taxPayable: 580000, refund: 45000, documents: ['Form16','Capital Gains','26AS'],  documentsReceived: true,  pendingFees: 0     },
    { clientId: clients[4]._id, client: 'Arvind Bose',  ay: 'AY 2024-25', itrType: 'ITR-4', status: 'overdue',      filedDate: null,         dueDate: '2024-10-31', assignee: 'Vikram Nair',  income: null,    taxPayable: null,   refund: null,  documents: ['BankStatement'],                documentsReceived: false, pendingFees: 8000  },
    { clientId: clients[5]._id, client: 'Meera Joshi',  ay: 'AY 2024-25', itrType: 'ITR-1', status: 'docs_pending', filedDate: null,         dueDate: '2024-12-31', assignee: 'Rahul Verma',  income: 650000,  taxPayable: 28000,  refund: null,  documents: ['Form16'],                       documentsReceived: false, pendingFees: 3500  },
  ]);
  console.log('✅ Created 6 ITR filings');

  // GST Filings
  await GSTFiling.create([
    { clientId: clients[0]._id, client: 'Ravi Kumar',   gstNumber: '27AABCU9603R1ZX', period: 'Nov 2024', returnType: 'GSTR-1',  status: 'filed',      filedDate: '2024-11-11', dueDate: '2024-11-11', taxAmount: 45200,  assignee: 'Sunita Patel', frequency: 'Monthly'   },
    { clientId: clients[1]._id, client: 'Lakshmi Devi', gstNumber: '29AADCF2598R1ZM', period: 'Nov 2024', returnType: 'GSTR-3B', status: 'pending',    filedDate: null,         dueDate: '2024-12-20', taxAmount: 18900,  assignee: 'Priya Mehta',  frequency: 'Monthly'   },
    { clientId: clients[3]._id, client: 'Sneha Sharma', gstNumber: '07AAECS8529Q1ZL', period: 'Nov 2024', returnType: 'GSTR-1',  status: 'processing', filedDate: '2024-11-10', dueDate: '2024-11-11', taxAmount: 125000, assignee: 'Sunita Patel', frequency: 'Monthly'   },
    { clientId: clients[4]._id, client: 'Arvind Bose',  gstNumber: '19AABCB4567H1ZQ', period: 'Nov 2024', returnType: 'GSTR-3B', status: 'filed',      filedDate: '2024-11-18', dueDate: '2024-11-20', taxAmount: 32100,  assignee: 'Vikram Nair',  frequency: 'Monthly'   },
    { clientId: clients[2]._id, client: 'Harish Patel', gstNumber: '24AABCP7892R1ZK', period: 'Q2 2024',  returnType: 'GSTR-9',  status: 'overdue',    filedDate: null,         dueDate: '2024-10-31', taxAmount: 89000,  assignee: 'Arjun Sharma', frequency: 'Quarterly' },
    { clientId: clients[0]._id, client: 'Ravi Kumar',   gstNumber: '27AABCU9603R1ZX', period: 'Nov 2024', returnType: 'GSTR-3B', status: 'pending',    filedDate: null,         dueDate: '2024-12-20', taxAmount: 41000,  assignee: 'Sunita Patel', frequency: 'Monthly'   },
  ]);
  console.log('✅ Created 6 GST filings');

  // Documents
  await Document.create([
    { clientId: clients[0]._id, client: 'Ravi Kumar',   name: 'Form 16 - FY2024',        type: 'Form16',       size: '245 KB', uploadedBy: 'Client', channel: 'portal',   status: 'verified', filing: 'ITR AY2024-25' },
    { clientId: clients[0]._id, client: 'Ravi Kumar',   name: 'Bank Statement - SBI',    type: 'BankStatement',size: '1.2 MB', uploadedBy: 'Client', channel: 'whatsapp', status: 'verified', filing: 'ITR AY2024-25' },
    { clientId: clients[1]._id, client: 'Lakshmi Devi', name: 'GST Purchase Register',   type: 'GSTData',      size: '540 KB', uploadedBy: 'Staff',  channel: 'portal',   status: 'pending',  filing: 'GST Nov 2024'  },
    { clientId: clients[2]._id, client: 'Harish Patel', name: 'PAN Card Copy',           type: 'KYC',          size: '180 KB', uploadedBy: 'Client', channel: 'whatsapp', status: 'verified', filing: 'Company Reg'   },
    { clientId: clients[3]._id, client: 'Sneha Sharma', name: 'Capital Gains Statement', type: 'CapitalGains', size: '320 KB', uploadedBy: 'Client', channel: 'email',    status: 'verified', filing: 'ITR AY2024-25' },
    { clientId: clients[4]._id, client: 'Arvind Bose',  name: 'Bank Statement - HDFC',   type: 'BankStatement',size: '890 KB', uploadedBy: 'Client', channel: 'whatsapp', status: 'pending',  filing: 'ITR AY2024-25' },
    { clientId: clients[5]._id, client: 'Meera Joshi',  name: 'Salary Slips Q1-Q4',      type: 'SalarySlip',   size: '2.1 MB', uploadedBy: 'Client', channel: 'portal',   status: 'pending',  filing: 'ITR AY2024-25' },
    { clientId: clients[1]._id, client: 'Lakshmi Devi', name: 'Sales Invoice - Oct',     type: 'Invoice',      size: '450 KB', uploadedBy: 'Staff',  channel: 'whatsapp', status: 'verified', filing: 'GST Nov 2024'  },
  ]);
  console.log('✅ Created 8 documents');

  // Invoices
  await Invoice.create([
    { clientId: clients[0]._id, client: 'Ravi Kumar',   service: 'GST Filing - Q3',      amount: 15000, gst: 2700, total: 17700, status: 'paid',    date: '2024-10-15', dueDate: '2024-11-15' },
    { clientId: clients[1]._id, client: 'Lakshmi Devi', service: 'GST Filing - Monthly', amount: 8000,  gst: 1440, total: 9440,  status: 'pending', date: '2024-11-01', dueDate: '2024-12-01' },
    { clientId: clients[2]._id, client: 'Harish Patel', service: 'ITR Filing FY2024',    amount: 25000, gst: 4500, total: 29500, status: 'overdue', date: '2024-09-15', dueDate: '2024-10-15' },
    { clientId: clients[3]._id, client: 'Sneha Sharma', service: 'Company Registration', amount: 45000, gst: 8100, total: 53100, status: 'paid',    date: '2024-11-05', dueDate: '2024-12-05' },
    { clientId: clients[4]._id, client: 'Arvind Bose',  service: 'GST Filing - Monthly', amount: 8000,  gst: 1440, total: 9440,  status: 'draft',   date: '2024-11-20', dueDate: '2024-12-20' },
    { clientId: clients[0]._id, client: 'Ravi Kumar',   service: 'ITR Filing FY2024',    amount: 20000, gst: 3600, total: 23600, status: 'paid',    date: '2024-10-01', dueDate: '2024-11-01' },
    { clientId: clients[5]._id, client: 'Meera Joshi',  service: 'ITR Filing FY2024',    amount: 7000,  gst: 1260, total: 8260,  status: 'pending', date: '2024-11-18', dueDate: '2024-12-18' },
  ]);
  console.log('✅ Created 7 invoices');

  // Reminders
  await Reminder.create([
    { title: 'GSTR-1 Filing',       client: 'Ravi Kumar',   clientId: clients[0]._id, dueDate: '2024-12-11', type: 'gst', priority: 'high',   status: 'pending',   channel: 'whatsapp' },
    { title: 'GSTR-3B Filing',      client: 'Lakshmi Devi', clientId: clients[1]._id, dueDate: '2024-12-20', type: 'gst', priority: 'medium', status: 'sent',      channel: 'email'    },
    { title: 'Advance Tax Q3',      client: 'Harish Patel', clientId: clients[2]._id, dueDate: '2024-12-15', type: 'tax', priority: 'high',   status: 'pending',   channel: 'both'     },
    { title: 'ITR Filing FY24',     client: 'Sneha Sharma', clientId: clients[3]._id, dueDate: '2024-12-31', type: 'itr', priority: 'medium', status: 'pending',   channel: 'email'    },
    { title: 'TDS Return Q3',       client: 'Arvind Bose',  clientId: clients[4]._id, dueDate: '2024-12-31', type: 'tds', priority: 'low',    status: 'scheduled', channel: 'whatsapp' },
    { title: 'Document Collection', client: 'Meera Joshi',  clientId: clients[5]._id, dueDate: '2024-12-10', type: 'doc', priority: 'high',   status: 'pending',   channel: 'whatsapp' },
  ]);
  console.log('✅ Created 6 reminders');

  // WA Templates
  await WATemplate.create([
    { name: 'GST Filing Reminder', category: 'reminder',     status: 'approved', sends: 1250, openRate: 78, body: 'Dear {{client_name}}, your {{return_type}} for {{period}} is due on {{due_date}}. Please share the required documents. - TaxFlow AI' },
    { name: 'ITR Deadline Alert',  category: 'alert',        status: 'approved', sends: 890,  openRate: 82, body: 'URGENT: Dear {{client_name}}, ITR filing deadline is {{days_left}} days away. Late filing penalty: Rs 5,000. Contact us now!' },
    { name: 'Payment Receipt',     category: 'transaction',  status: 'approved', sends: 456,  openRate: 95, body: 'Payment of Rs {{amount}} received for {{service}}. Invoice: {{invoice_id}}. Thank you! - TaxFlow AI' },
    { name: 'Filing Completed',    category: 'confirmation', status: 'approved', sends: 734,  openRate: 96, body: 'Dear {{client_name}}, your {{return_type}} has been successfully filed! Acknowledgement No: {{ack_no}}. - TaxFlow AI' },
    { name: 'Document Request',    category: 'document',     status: 'approved', sends: 620,  openRate: 74, body: 'Dear {{client_name}}, please share the following documents: {{doc_list}}. - TaxFlow AI' },
    { name: 'UPI Payment Link',    category: 'payment',      status: 'approved', sends: 380,  openRate: 88, body: 'Dear {{client_name}}, invoice of Rs {{amount}} is pending for {{service}}. Pay now: {{upi_link}} - TaxFlow AI' },
    { name: 'Welcome Onboarding',  category: 'onboarding',   status: 'approved', sends: 210,  openRate: 91, body: 'Welcome to TaxFlow AI, {{client_name}}! Your dedicated CA: {{ca_name}}.' },
  ]);
  console.log('✅ Created 7 WhatsApp templates');

  console.log('\n🎉 Database seeded successfully!');
  console.log('📧 Login: arjun@taxflow.ai  |  Password: password123');
  await mongoose.connection.close();
};

seed().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
