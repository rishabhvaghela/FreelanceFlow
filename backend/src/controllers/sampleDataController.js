import Client from "../models/Client.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Invoice from "../models/Invoice.js";
import TimeEntry from "../models/TimeEntry.js";
import asyncHandler from "../utils/asyncHandler.js";

export const loadSampleData = asyncHandler(async (req, res) => {
  const user = req.user._id;
  const existing = await Client.countDocuments({ user });
  if (existing > 0) return res.status(409).json({ success: false, message: "Sample data can only be loaded into an empty workspace. Remove existing client data first." });

  const clients = await Client.insertMany([
    { user, name: "Aarav Mehta", company: "Northstar Studio", email: "aarav@example.com", hourlyRate: 1800 },
    { user, name: "Priya Shah", company: "Bloom Digital", email: "priya@example.com", hourlyRate: 1500 }
  ]);
  const projects = await Project.insertMany([
    { user, client: clients[0]._id, name: "Brand Identity System", description: "Brand strategy and visual identity", status: "in-progress", budget: 95000, billingType: "hourly", hourlyRate: 1800, startDate: new Date(Date.now()-18*86400000), dueDate: new Date(Date.now()+12*86400000) },
    { user, client: clients[1]._id, name: "E-commerce Website", description: "Responsive storefront and checkout experience", status: "planning", budget: 140000, billingType: "fixed", startDate: new Date(), dueDate: new Date(Date.now()+30*86400000) }
  ]);
  const tasks = await Task.insertMany([
    { user, project: projects[0]._id, title: "Finalize logo concepts", status: "completed", priority: "high", dueDate: new Date(Date.now()-2*86400000) },
    { user, project: projects[0]._id, title: "Prepare brand guidelines", status: "in-progress", priority: "high", dueDate: new Date(Date.now()+4*86400000) },
    { user, project: projects[1]._id, title: "Create wireframes", status: "todo", priority: "medium", dueDate: new Date(Date.now()+8*86400000) }
  ]);
  const now = new Date();
  const entries = await TimeEntry.insertMany([
    { user, project: projects[0]._id, task: tasks[0]._id, description: "Logo exploration and refinement", startTime: new Date(now.getTime()-5*86400000), endTime: new Date(now.getTime()-5*86400000+3*3600000), duration: 10800, hourlyRate: 1800, status: "stopped", entryType: "manual", billable: true },
    { user, project: projects[0]._id, task: tasks[1]._id, description: "Brand guideline layout", startTime: new Date(now.getTime()-2*86400000), endTime: new Date(now.getTime()-2*86400000+2*3600000), duration: 7200, hourlyRate: 1800, status: "stopped", entryType: "manual", billable: true }
  ]);
  const subtotal = 5 * 1800;
  const invoice = await Invoice.create({ user, client: clients[0]._id, project: projects[0]._id, invoiceNumber: `FF-DEMO-${Date.now()}`, issueDate: now, dueDate: new Date(now.getTime()+14*86400000), items: [{ description: "Brand identity design — 5 hours", quantity: 5, rate: 1800, amount: subtotal }], subtotal, total: subtotal, status: "sent", timeEntries: entries.map(e=>e._id) });
  await TimeEntry.updateMany({ _id: { $in: entries.map(e=>e._id) }, user }, { $set: { billable: false } });
  res.status(201).json({ success: true, message: "Sample workspace data loaded.", counts: { clients: clients.length, projects: projects.length, tasks: tasks.length, timeEntries: entries.length, invoices: 1 } });
});
