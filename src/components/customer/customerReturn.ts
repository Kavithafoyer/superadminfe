type Params = { get(name: string): string | null };

export function overviewPosition() {
  const shell = document.querySelector<HTMLElement>('.app-page-shell');
  return Math.max(0, Math.round(shell?.scrollTop ?? window.scrollY));
}

export function customerReturn(params: Params) {
  const account = params.get('account');
  const position = params.get('overviewScroll');
  const query = new URLSearchParams();
  if (account) query.set('account', account);
  let overviewUrl: string | undefined;
  if (account && position && /^\d{1,8}$/.test(position)) {
    query.set('overviewScroll', position);
    overviewUrl = '/customer/overview?' + new URLSearchParams({ id: account, tab: 'overview', overviewScroll: position });
  }
  return { overviewUrl, suffix: account ? '?' + query.toString() : '' };
}
