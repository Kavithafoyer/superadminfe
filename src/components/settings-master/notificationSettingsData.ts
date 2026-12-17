import { z } from 'zod';
import { Bell, Mail, MessageCircle, MessageSquare, Smartphone } from 'lucide-react';

export const channels = ['Email', 'In-App', 'WhatsApp', 'SMS', 'Push'] as const;
export type Channel = typeof channels[number];
export const channelDetails = {
  Email: { icon: Mail, label: 'Email (SMTP)' },
  'In-App': { icon: Bell, label: 'In-App (Platform)' },
  WhatsApp: { icon: MessageCircle, label: 'WhatsApp (Cloud API)' },
  SMS: { icon: MessageSquare, label: 'SMS (OTP / Transactional)' },
  Push: { icon: Smartphone, label: 'Push (Mobile App)' },
};
export const recipients = ['Sales Executive', 'Assigned User', 'Approver (Role)', 'Owner & Manager', 'Project Team'];
export const templateSchema = z.object({
  id: z.string().min(1), name: z.string().trim().min(1), event: z.string().trim().min(1),
  channels: z.array(z.enum(channels)).min(1), recipient: z.string().trim().min(1),
  subject: z.string().trim().min(1), message: z.string().trim().min(1).max(500), active: z.boolean(),
});
export type NotificationTemplate = z.infer<typeof templateSchema>;
export const initialTemplates: NotificationTemplate[] = [
  { id: 'lead', name: 'Lead Created Notification', event: 'Lead Created', channels: ['Email', 'In-App', 'WhatsApp'], recipient: 'Sales Executive', subject: 'New Lead Assigned – {{LeadName}}', message: 'A new lead ({{LeadName}}) has been assigned to you. Please review and take action.', active: true },
  { id: 'task', name: 'Task Assignment Alert', event: 'Task Assigned', channels: ['Email', 'In-App'], recipient: 'Assigned User', subject: 'Task assigned – {{TaskName}}', message: 'You have been assigned {{TaskName}}.', active: true },
  { id: 'approval', name: 'Approval Request', event: 'Approval Initiated', channels: ['Email', 'In-App'], recipient: 'Approver (Role)', subject: 'Approval requested', message: 'Please review the request from {{UserName}}.', active: true },
  { id: 'sla', name: 'SLA Breach Alert', event: 'SLA Breach', channels: ['Email', 'WhatsApp'], recipient: 'Owner & Manager', subject: 'SLA breached – {{TaskName}}', message: '{{TaskName}} has exceeded its SLA.', active: false },
  { id: 'milestone', name: 'Project Milestone Update', event: 'Milestone Completed', channels: ['Email'], recipient: 'Project Team', subject: 'Project milestone completed', message: 'A milestone for {{ProjectName}} is complete.', active: true },
];

export const initialNotificationSettings = {
  templates: initialTemplates,
  events: [
    { name: 'Lead Created', condition: 'When a new lead is added' },
    { name: 'Task Assigned', condition: 'When a task is assigned' },
    { name: 'Approval Initiated', condition: 'When an approval is submitted' },
    { name: 'SLA Breach', condition: 'When a task exceeds its SLA' },
    { name: 'Milestone Completed', condition: 'When a milestone is completed' },
  ],
  enabled: ['Email', 'WhatsApp', 'In-App', 'Push'] as Channel[],
  preferences: ['Email', 'WhatsApp', 'In-App', 'Push'] as Channel[],
  senderNames: {} as Partial<Record<Channel, string>>,
};
