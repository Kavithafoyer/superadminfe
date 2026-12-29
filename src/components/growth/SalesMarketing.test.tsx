import fixtures from './salesMarketing.qa.json';
import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { baseApi } from '@/service/baseApi';
import {
  CampaignManagementScreen, ConversionAnalyticsScreen, DemoRequestsScreen,
  LeadEnquiryManagementScreen, PartnerRecruitmentCampaignsScreen,
  ReferralTrackingScreen, SalesPipelineScreen,
} from './index';

const cases = [
  ['Lead & Enquiry Management', LeadEnquiryManagementScreen, 'LeadsKPI'],
  ['Demo Requests', DemoRequestsScreen, 'DemoRequestKPI'],
  ['Campaign Management', CampaignManagementScreen, 'CampaignKPI'],
  ['Partner Recruitment Campaigns', PartnerRecruitmentCampaignsScreen, 'PartnerRecruitmentCampaignKPI'],
  ['Referral Tracking', ReferralTrackingScreen, 'ReferralTrackingKPI'],
  ['Sales Pipeline', SalesPipelineScreen, 'DealPipeline'],
  ['Conversion Analytics', ConversionAnalyticsScreen, 'ConversionAnalyticsOverview'],
] as const;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
});

for (const [title, Screen, endpoint] of cases) {
  test.each([200, 503])(title + ' handles HTTP %i', async (status) => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://qa.invalid');
    localStorage.setItem('tenant', 'demo');
    // Node fetch rejects jsdom's AbortSignal. Only the mock transport runs here.
    vi.stubGlobal('Request', class extends Request {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(input, { ...init, signal: undefined });
      }
    });
    const requests: string[] = [];
    const referralLists: Record<string, string> = {
      '/demo/partner/PartnerWithoutPagination/': 'Partner',
      '/demo/superadmin/CustomerAccountListWithoutPagination/': 'Customer',
      '/demo/useradmin/UsersList/': 'Employee',
      '/demo/superadmin/ProductMasterListWithoutPagination/': 'Product',
    };
    const searches = new Map<string, string | null>();
    vi.stubGlobal('fetch', async (request: Request) => {
      requests.push(new URL(request.url).pathname);
      const route = new URL(request.url).pathname.split('/').filter(Boolean).pop()!;
      searches.set(route, new URL(request.url).searchParams.get('search'));
      const url = new URL(request.url);
      const source = referralLists[url.pathname];
      if (status === 200 && endpoint === 'ReferralTrackingKPI' && source && url.searchParams.get('purpose') === 'referral') {
        return Response.json([{ id: 1, label: 'Test ' + source }]);
      }
      const body = status === 503 ? { detail: 'Unavailable' } : fixtures[route as keyof typeof fixtures] ?? [];
      return new Response(JSON.stringify(body), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    });
    const store = configureStore({
      reducer: { [baseApi.reducerPath]: baseApi.reducer },
      middleware: getDefault => getDefault().concat(baseApi.middleware),
    });
    const view = render(<Provider store={store}><Screen /></Provider>);
    await act(async () => {
      await Promise.all(store.dispatch(baseApi.util.getRunningQueriesThunk()));
    });
    expect(requests).toContain('/demo/superadmin/' + endpoint + '/');
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
    if (status === 200) {
      const text = title === 'Conversion Analytics' ? 'Leads / Enquiries' : 'Sample';
      await waitFor(() => expect(view.container.textContent).toContain(text));
      if (endpoint === 'ReferralTrackingKPI') {
        fireEvent.click(screen.getByRole('button', { name: 'Add Referral' }));
        const payout = screen.getByLabelText('Payout Date') as HTMLInputElement;
        const stage = screen.getByRole('combobox', { name: 'Stage / Status' });
        const source = screen.getByRole('combobox', { name: 'Referral Source' });
        const reward = screen.getByRole('spinbutton', { name: 'Reward / Payout (on Conversion)' });
        const company = screen.getByRole('textbox', { name: 'Referred Company' });
        const person = screen.getByRole('textbox', { name: 'Contact Person' });
        const referrer = screen.getByRole('combobox', { name: 'Referrer Name' }) as HTMLInputElement;
        const product = screen.getByRole('combobox', { name: 'Product / Edition' });
        const date = document.getElementById('referral-referral-date')!;
        const change = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
        for (const field of [stage, source, company, person, referrer, product, date]) {
          expect(field.hasAttribute('required')).toBe(true);
          expect(document.querySelector(`label[for="${field.id}"]`)?.textContent).toContain('*');
          expect((field as HTMLInputElement).value).toBe('');
        }
        expect(referrer.disabled).toBe(true);
        change(company, 'Test company');
        change(person, 'Test contact');
        change(product, '1');
        for (const type of ['Partner', 'Employee', 'Customer']) {
          change(source, type);
          expect(referrer.value).toBe('');
          fireEvent.focus(referrer);
          const optionBtn = await screen.findByRole('button', { name: 'Test ' + type + ' (#1)' });
          fireEvent.mouseDown(optionBtn);
          expect(referrer.value).toBe('Test ' + type + ' (#1)');
        }
        change(source, 'Other');
        for (const path of Object.keys(referralLists)) expect(requests).toContain(path);
        expect(requests).not.toContain('/demo/superadmin/ReferralOptions/');
        expect(referrer.value).toBe('');
        change(referrer, 'New name');
        change(stage, 'Submitted');
        change(date, '2026-11-01');
        expect(screen.queryByText(/Required field/)).toBeNull();
        const email = screen.getByRole('textbox', { name: 'Contact Email' });
        const phone = screen.getByRole('textbox', { name: 'Contact Phone' });
        expect(payout.form!.checkValidity()).toBe(false);
        change(email, 'test@example.org');
        expect(payout.form!.checkValidity()).toBe(false);
        change(email, '');
        change(phone, '1234567890');
        expect(payout.form!.checkValidity()).toBe(false);
        change(email, 'test@example.org');
        expect(payout.form!.checkValidity()).toBe(false);
        expect(reward.hasAttribute('required')).toBe(true);
        change(reward, '500');
        expect(payout.form!.checkValidity()).toBe(true);
        const submit = payout.form!.querySelector<HTMLButtonElement>('button[type="submit"]')!;
        expect(payout.disabled).toBe(true);
        expect(submit.disabled).toBe(false);
        fireEvent.change(stage, { target: { value: 'Converted' } });
        fireEvent.change(reward, { target: { value: '0' } });
        expect(payout.disabled).toBe(true);
        fireEvent.change(reward, { target: { value: '500' } });
        expect(payout.disabled).toBe(false);
        fireEvent.change(payout, { target: { value: '2026-12-01' } });
        expect(reward.hasAttribute('required')).toBe(true);
        expect(submit.disabled).toBe(false);
        fireEvent.change(stage, { target: { value: 'Qualified' } });
        expect(submit.disabled).toBe(true);
        expect(payout.disabled).toBe(false);
        expect(screen.getByText(/Clear the payout date/)).toBeTruthy();
        fireEvent.change(payout, { target: { value: '' } });
        expect(reward.hasAttribute('required')).toBe(true);
        expect(submit.disabled).toBe(false);
      }
      if (['LeadsKPI', 'DemoRequestKPI', 'CampaignKPI'].includes(endpoint)) {
        fireEvent.change(screen.getByPlaceholderText(/^Search/i), { target: { value: 'ZZZnomatch' } });
        await waitFor(() => {
          expect(searches.get(endpoint)).toBe('ZZZnomatch');
          if (endpoint === 'LeadsKPI') expect(searches.get('LeadsCharts')).toBe('ZZZnomatch');
        });
        const createLabel = endpoint === 'LeadsKPI' ? 'Capture Lead'
          : endpoint === 'DemoRequestKPI' ? 'New Demo Request' : 'Create Campaign';
        fireEvent.click(screen.getByRole('button', { name: createLabel }));
        const fields = document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
          'form input, form select, form textarea',
        );
        expect(fields.length).toBeGreaterThan(5);
        for (const field of fields) expect(field.value).toBe('');
        expect(document.querySelector('form [aria-pressed="true"]')).toBeNull();
      }
    }
    view.unmount();
    store.dispatch(baseApi.util.resetApiState());
  });
}
