import { resolveEmailLinks } from './emailLinks';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  useCampaignContactsQuery, useCampaignTemplatesAllQuery, useSendCampaignEmailMutation,
  type Campaign, type Contact, type Audience,
} from '@/service/api/campaignApi';
import { useSendRecruitmentMailMutation, type RecruitmentCampaign } from '@/service/api/partnerRecruitmentApi';
import { checkRecipientEmail } from './ManualEmailInput';
import { campaignEmail, deliveryIssue } from './campaignEmail';

const groups: Audience[] = ['leads', 'customers', 'partners'];

export function useCreateAndSend(enabled: boolean, channels: string[], templateId: number | undefined,
  status: string, start: string | null, end: string | null, audience?: string) {
  const recruitment = audience === undefined;
  const target = recruitment ? 'partners' : audience.trim().toLowerCase();
  const shown = enabled && channels.some(c => /^(mail|email)$/i.test(c));
  const wanted = (key: Audience) => shown && !!templateId &&
    [key, key.slice(0, -1), 'all audiences', 'all'].includes(target);
  const leads = useCampaignContactsQuery({ source: 'leads', campaign: '' }, { skip: !wanted('leads'), refetchOnMountOrArgChange: true });
  const customers = useCampaignContactsQuery({ source: 'customers', campaign: '' }, { skip: !wanted('customers'), refetchOnMountOrArgChange: true });
  const partners = useCampaignContactsQuery({ source: 'partners', campaign: '' }, { skip: !wanted('partners'), refetchOnMountOrArgChange: true });
  const lists = { leads, customers, partners };
  const templates = useCampaignTemplatesAllQuery({
    module: recruitment ? 'partner_recruitment' : 'campaign', channel: 'Email', status: 'Active',
  }, { skip: !shown || !templateId });
  const template = templates.currentData?.find(t => t.id === templateId && t.Status === 'Active' && t.Channel === 'Email' &&
    t.Module === (recruitment ? 'partner_recruitment' : 'campaign'));
  const [salesSend, sales] = useSendCampaignEmailMutation();
  const [partnerSend, partner] = useSendRecruitmentMailMutation();
  const sending = sales.isLoading || partner.isLoading;
  const contacts = new Map<string, Contact & { group: Audience }>();
  let skipped = 0;
  for (const group of groups.filter(wanted)) {
    for (const row of lists[group].currentData || []) {
      const email = row.email.trim().toLowerCase();
      if (checkRecipientEmail(email)) { skipped++; continue; }
      if (!contacts.has(email)) contacts.set(email, { ...row, email, group });
    }
  }
  const rows = [...contacts.values()];
  const addresses = [...contacts.keys()];
  const queries = groups.filter(wanted).map(group => lists[group]);
  const today = new Date().toLocaleDateString('sv-SE');
  const linkIssue = template ? resolveEmailLinks(template.Subject || '', template.Body_Template || '', template.Channel_Metadata).issue : '';
  const reason = !templateId ? 'Choose an Email template to send immediately.'
    : templates.isError || queries.some(q => q.isError) ? 'Unable to load the template or recipients.'
    : templates.isFetching || queries.some(q => q.isFetching) ? 'Checking recipients...'
    : !template?.Subject || !template.Body_Template ? 'Choose an active email template with a subject and message.'
    : linkIssue ? linkIssue
    : template.Media_Attachments?.some(item => !/^https?:\/\//i.test(item.url)) ? 'Replace uploaded files with shared links before sending.'
    : recruitment && template.Subject.length > 250 ? 'Shorten the email subject to 250 characters.'
    : !target ? 'Select a target audience.'
    : !rows.length ? 'No eligible email addresses in this audience.'
    : status !== 'Running' || (start && start > today) || (end && end < today)
      ? 'Immediate sending requires a running campaign within its dates.' : '';
  const summary = shown && <div className="rounded-lg bg-purple-50 p-3 text-xs text-purple-900">
    {reason || <>Create &amp; Send immediately emails {rows.length} unique {rows.length === 1 ? 'address' : 'addresses'} in {audience || 'Partners'}.
      {skipped > 0 && <> Skipping {skipped} missing or invalid addresses.</>}</>}
  </div>;
  const button = (busy: boolean) => shown && <Button size="sm" type="submit" value="send"
    onClick={e => { if (!window.confirm('Create this campaign and send immediately to ' + rows.length + ' unique addresses?')) e.preventDefault(); }}
    disabled={!!reason || busy || sending} className="bg-[#6222cc] text-white">
    {sending ? 'Sending...' : 'Create & Send'}</Button>;

  async function deliver(record: Campaign | RecruitmentCampaign) {
    if (!template?.Subject || reason || deliveryIssue(record) || (record.template_mappings?.Email ?? record.Channel_Templates?.Email) !== template.id) {
      toast.error('Campaign saved without sending. Check the active email template.');
      return;
    }
    try {
      const ids = (group: Audience) => rows.filter(r => r.group === group).map(r => r.id);
      const message = template.Body_Template;
      const draft = campaignEmail(template, template.Subject, message, rows, addresses, '', record);
      if (draft.missing.length || draft.files.length) {
        toast.error('Campaign saved without sending. Check personalization fields and attachments.');
        return;
      }
      const common = { ...draft.payload, register_base_url: window.location.origin };
      const result = 'Recruitment_Campaign_ID' in record
        ? await partnerSend({ ...common, Recruitment_Campaign_ID: record.Recruitment_Campaign_ID,
            partners: rows.map(({ id, email }) => ({ id, email })), manual_emails: [], message: draft.payload.body }).unwrap()
        : await salesSend({ ...common, id: record.id, recipients: [], preview_emails: addresses,
            lead_ids: ids('leads'), account_ids: ids('customers'), partner_ids: ids('partners') }).unwrap();
      if (result.failed_count) toast.error('Campaign created. Sent ' + result.sent_count + ', failed ' + result.failed_count + '.');
      else toast.success('Campaign created. Emails sent: ' + result.sent_count);
    } catch (err) {
      const error = (err as { data?: { Error?: string } }).data?.Error;
      toast.error('Campaign saved. ' + (error || 'Delivery unconfirmed. Check before resending.'));
    }
  }
  return { summary, button, sending, reason, deliver };
}
