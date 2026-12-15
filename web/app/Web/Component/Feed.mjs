// @ts-check
/** @namespace Mindstream_Web_Component_Feed  @description DI-managed Mindstream module. */
export default class Mindstream_Web_Component_Feed {
  /**
 * @param {object} deps
 * @param {Mindstream_Web_Platform_Browser$} deps.browser
 * @param {Mindstream_Web_Transport_Feed$} deps.feedTransport
 * @param {Mindstream_Web_InterestFilter$} deps.interestFilter
 * @param {Mindstream_Web_InterestIndicator$} deps.interestIndicator
 * @param {Mindstream_Web_InterestScore$} deps.interestScores
 */
constructor({ browser, feedTransport, interestFilter, interestIndicator, interestScores }) {
    const HTMLElement = browser.HTMLElement;
    const document = browser.document;
    /**
 * @returns {unknown}
 */
const storage = () => browser.getStorage();
    /**
 * @param {unknown} value
 * @returns {unknown}
 */
const normalizeThreshold = (value) => value === null || value === '' || !Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100 ? null : Math.round(Number(value));
    return class Mindstream_Web_Feed extends HTMLElement {
      /**
 */
      constructor() { super(); this._initialized = false; this._state = { attentionReady: false, cards: new Map(), cursor: null, done: false, filterEnabled: interestFilter.defaults.enabled, items: new Map(), loading: false, manualThreshold: null, markers: new Map(), permalinkId: this._getPermalinkId(), resolvedThresholdPercent: 0, scoringError: false, sources: new Map() }; }
      /**
 * @returns {unknown}
 */
      connectedCallback() { if (!this._initialized) { this._initialized = true; interestScores.init(); this._state.attentionReady = true; this._loadSettings(); this._render(); this._upgradeHeader(); } this._pageObserver = new browser.IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) this._loadMore(); }, { rootMargin: '200px 0px' }); this._pageObserver.observe(this._sentinel); if (!this._state.items.size) this._loadInitial(); }
      /**
 * @returns {unknown}
 */
disconnectedCallback() { this._pageObserver?.disconnect(); this._pageObserver = null; }
      /**
 * @returns {unknown}
 */
      _loadSettings() { try { this._state.manualThreshold = normalizeThreshold(storage().getItem('mindstream:threshold') ?? storage().getItem('mindstream:interestFilterThreshold')); const enabled = storage().getItem('mindstream:interestFilterEnabled'); this._state.filterEnabled = enabled === 'true' ? true : enabled === 'false' ? false : interestFilter.defaults.enabled; } catch {} }
      /** @returns {number|null} */
      _getPermalinkId() { const value = new browser.URL(browser.getLocation().href).searchParams.get('publication'); const id = Number(value); return Number.isSafeInteger(id) && id > 0 ? id : null; }
      /** @returns {void} */
      _upgradeHeader() {
        const header = Array.from(this.children).find((element) => element.className === 'feed-header');
        const top = header?.children[0];
        const text = top?.children[0];
        const actions = top?.children[1];
        const about = text?.children[0];
        const home = text?.children[1];
        if (!header || !top || !text || !actions || !about || !home) throw new Error('Application header structure is incomplete.');
        header.children[1]?.remove();
        const left = document.createElement('div'); left.className = 'feed-header-side feed-header-side--identity'; left.append(about, home);
        const center = document.createElement('div'); center.className = 'feed-header-controls'; center.append(this._refreshButton, this._filterButton, this._identityMenu);
        const right = document.createElement('div'); right.className = 'feed-header-side feed-header-side--projects';
        const feedback = document.createElement('a'); feedback.className = 'feed-project-link'; feedback.href = 'https://github.com/flancer32/mindstream/issues/new'; feedback.target = '_blank'; feedback.rel = 'noopener noreferrer'; feedback.setAttribute('aria-label', 'Send feedback'); feedback.title = 'Send feedback';
        const feedbackIcon = document.createElement('span'); feedbackIcon.textContent = '✉'; feedbackIcon.setAttribute('aria-hidden', 'true'); feedback.append(feedbackIcon);
        const source = document.createElement('a'); source.className = 'feed-project-link'; source.href = 'https://github.com/flancer32/mindstream'; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.setAttribute('aria-label', 'Source code'); source.title = 'Source code';
        const sourceIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sourceIcon.setAttribute('viewBox', '0 0 24 24'); sourceIcon.setAttribute('aria-hidden', 'true'); sourceIcon.setAttribute('width', '22'); sourceIcon.setAttribute('height', '22');
        const sourceMark = document.createElementNS('http://www.w3.org/2000/svg', 'path'); sourceMark.setAttribute('d', 'M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.65-1.24-1.65-1.02-.7.08-.69.08-.69 1.12.08 1.7 1.15 1.7 1.15 1 .1.75 2.45 3.74 1.76.1-.73.4-1.23.7-1.51-2.47-.28-5.06-1.24-5.06-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.6 5.24-5.08 5.51.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z'); sourceIcon.append(sourceMark); source.append(sourceIcon);
        right.append(feedback, source); top.replaceChildren(left, center, right);
      }
      /** @returns {Promise<unknown>} */
      async _loadInitial(prefetched = null) {
        if (!this._state.permalinkId) return await this._loadMore();
        if (this._state.loading) return;
        this._state.loading = true;
        this._setBusy(true);
        this._updateStatus('Loading article…');
        try {
          const payload = prefetched ?? await feedTransport.getPublication(this._state.permalinkId);
          for (const source of payload.sources) this._state.sources.set(source.code, source);
          if (!payload.items.length) {
            this._updateStatus('This article is not available. Return to Mindstream to explore the feed.');
            return;
          }
          this._appendItems(payload.items);
          this._updateStatus('');
        } catch (error) {
          console.error(error);
          this._loadFailed = true;
          this._showLoadFailure();
        } finally {
          this._state.loading = false;
          this._state.done = true;
          this._setBusy(false);
        }
      }
      /**
 * @param {unknown} value
 * @returns {unknown}
 */
_formatDate(value) { if (!value) return 'Date unavailable'; const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Unknown date' : new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date); }
      /**
 * @returns {unknown}
 */
_hasInterestProfile() { return this._state.attentionReady && interestScores.hasInterestProfile(); }
_clearInactiveScoringState() {
  if (this._hasInterestProfile()) return false;
  this._state.scoringError = false;
  this._scoringFailureItems = [];
  this._scoringContinuationItems = [];
  this._refreshProjection();
  return true;
}
      /**
 * @returns {unknown}
 */
_hasVisibleCards() { return Array.from(this._state.cards.values()).some((card) => !card.hidden); }
      /**
 * @returns {Promise<unknown>}
 */
async _loadMore(prefetched = null) {
  if (this._state.permalinkId || this._state.loading || this._state.done || this._loadFailed || (this._state.scoringError && this._state.filterEnabled && this._hasInterestProfile())) return;
  this._state.loading = true;
  let batchItems = [];
  this._setBusy(true);
  this._updateStatus('Loading articles…');
  try {
    const payload = prefetched ?? await feedTransport.getPage({ cursor: this._state.cursor });
    for (const source of payload.sources) this._state.sources.set(source.code, source);
    const items = payload.items;
    batchItems = items;
    if (!items.length) {
      this._state.done = true;
      this._updateStatus(this._state.items.size ? 'You’re all caught up.' : 'No articles yet. Check back soon.');
      return;
    }
    this._appendItems(items);
    const next = payload.cursor || null;
    this._state.done = !next || (next.id === this._state.cursor?.id && next.publishedAt === this._state.cursor?.publishedAt);
    this._state.cursor = next;
    await this._loadScoringVectors(items);
  } catch (error) {
    console.error(error);
    this._loadFailed = true;
    this._showLoadFailure();
  } finally {
    this._state.loading = false;
    this._setBusy(false);
    if (!this._loadFailed && !this._state.done && !this._state.scoringError && this._state.filterEnabled && this._hasInterestProfile() && batchItems.length && !batchItems.some((item) => !this._state.cards.get(item.id)?.hidden)) {
      await this._loadMore();
      return;
    }
    if (!this._loadFailed && !this._state.scoringError) {
      if (!this._state.done) this._updateStatus('');
      else if (!this._state.items.size) { if (!this._status.textContent) this._updateStatus('No articles yet. Check back soon.'); }
      else if (!this._hasVisibleCards() && this._state.filterEnabled && this._hasInterestProfile()) this._showFilteredEmptyStatus();
      else this._updateStatus('You’re all caught up.');
    } else if (!this._loadFailed && this._state.scoringError) this._showScoringUnavailable();
    this._observePagination();
  }
}

_observePagination() {
  if (!this._loadFailed && !this._state.done && !(this._state.scoringError && this._state.filterEnabled && this._hasInterestProfile()) && this._pageObserver) {
    this._pageObserver.unobserve(this._sentinel);
    this._pageObserver.observe(this._sentinel);
  }
}

_setBusy(busy) {
  this.setAttribute('aria-busy', String(busy));
  if (this._refreshButton) this._refreshButton.disabled = busy;
}

async _waitForPendingScoring() {
  while (this._scoringPendingById?.size) await Promise.allSettled(new Set(this._scoringPendingById.values()));
}

async _refreshFeed() {
  if (this._state.loading || this._retryingScoring) return;
  this._state.loading = true;
  this._setBusy(true);
  this._updateStatus('Loading articles…');
  try {
    const payload = this._state.permalinkId
      ? await feedTransport.getPublication(this._state.permalinkId)
      : await feedTransport.getPage({cursor: null});
    let filterBeforeCommit = !this._state.permalinkId && this._hasInterestProfile() && this._state.filterEnabled;
    if (filterBeforeCommit) {
      await this._waitForPendingScoring();
      if (!this._hasInterestProfile()) filterBeforeCommit = false;
      if (filterBeforeCommit) {
        try {
          await this._resolveVectorsTracked(payload.items);
        } catch (error) {
          if (this._hasInterestProfile()) throw error;
          filterBeforeCommit = false;
        }
      }
      if (filterBeforeCommit && !this._hasInterestProfile()) filterBeforeCommit = false;
      if (filterBeforeCommit && payload.items.some((item) => interestScores.scoreItem(item) === null)) throw new Error('Scoring vectors are unavailable for the refreshed feed.');
    }
    if (filterBeforeCommit) {
      const oldCards = Array.from(this._state.cards.values());
      this._state.cards = new Map();
      this._state.items = new Map();
      this._state.markers = new Map();
      this._state.sources = new Map(payload.sources.map((source) => [source.code, source]));
      this._state.cursor = payload.cursor || null;
      this._state.done = !payload.cursor;
      this._state.scoringError = false;
      this._loadFailed = false;
      this._refreshFailed = false;
      this._appendItems(payload.items);
      this._state.loading = false;
      this._refreshProjection();
      for (const card of oldCards) card.remove();
      if (!payload.items.length) this._updateStatus('No articles yet. Check back soon.');
      if (!this._state.done) this._observePagination();
      return;
    }
    for (const card of this._state.cards.values()) card.remove();
    this._state.cards.clear();
    this._state.items.clear();
    this._state.markers.clear();
    this._state.sources.clear();
    this._state.cursor = null;
    this._state.done = false;
    this._state.scoringError = false;
    this._loadFailed = false;
    this._refreshFailed = false;
    this._state.loading = false;
    if (this._state.permalinkId) await this._loadInitial(payload);
    else await this._loadMore(payload);
  } catch (error) {
    console.error(error);
    this._loadFailed = true;
    this._refreshFailed = true;
    this._showLoadFailure();
  } finally {
    this._state.loading = false;
    this._setBusy(false);
  }
}

_setFilterEnabled(enabled) {
  this._state.filterEnabled = enabled;
  this._identityMenu.filterEnabled = enabled;
  this._syncFilterButton();
  this._saveSettings();
  if (enabled && this._hasInterestProfile()) void this._resolveLoadedScores();
  else { this._refreshProjection(); this._observePagination(); }
}

_syncFilterButton() {
  if (!this._filterButton) return;
  this._filterMark ??= this._filterButton.children?.[0]?.children?.[0];
  const enabled = this._state.filterEnabled;
  this._filterOffMark?.setAttribute('d', 'M4 5h16M4 12h16M4 19h16');
  this._filterButton.setAttribute('aria-pressed', String(enabled));
  this._filterButton.setAttribute('aria-label', enabled ? 'Disable interest filter' : 'Enable interest filter');
  this._filterButton.title = enabled ? 'Disable interest filter' : 'Enable interest filter';
  if (this._filterMark) this._filterMark.style.display = enabled ? '' : 'none';
  this._filterOffMark.style.display = enabled ? 'none' : '';
}

_showLoadFailure() {
  this._updateStatus(this._state.items.size ? 'Could not load more articles. You can keep reading.' : 'Could not load articles. Check your connection and try again.');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'feed-status__action';
  retry.textContent = '↻';
  retry.setAttribute('aria-label', 'Try again');
  retry.title = 'Try again';
  retry.addEventListener('click', () => {
    this._loadFailed = false;
    return this._refreshFailed ? this._refreshFeed() : this._state.permalinkId ? this._loadInitial() : this._loadMore();
  });
  this._status?.append(retry);
}

/** @param {readonly Mindstream_Shared_Api_Feed_Item[]} items @returns {Promise<void>} */
async _loadScoringVectors(items) {
  if (!this._hasInterestProfile() || this._state.permalinkId) {
    this._refreshProjection();
    return;
  }
  if (!this._state.filterEnabled) {
    this._refreshProjection();
    void this._resolveScoringItems(items);
    return;
  }
  await this._resolveScoringItems(items);
}

async _resolveScoringItems(items) {
  try {
    await this._resolveVectorsTracked(items);
  } catch (error) {
    console.error(error);
    const failedById = new Map((this._scoringFailureItems ?? []).map((item) => [item.id, item]));
    for (const item of items) failedById.set(item.id, item);
    this._scoringFailureItems = Array.from(failedById.values());
    this._scoringContinuationItems = items;
  }
  if (this._clearInactiveScoringState()) return;
  const unresolved = Array.from(this._state.items.values()).filter((item) => interestScores.scoreItem(item) === null);
  const pendingIds = new Set(this._scoringPendingById.keys());
  this._state.scoringError = unresolved.some((item) => !pendingIds.has(item.id));
  if (!this._state.scoringError) this._scoringFailureItems = [];
  this._refreshProjection();
  if (this._state.scoringError) this._showScoringUnavailable();
}

async _resolveVectorsTracked(items) {
  this._scoringPendingById ??= new Map();
  const prior = new Set(items.map((item) => this._scoringPendingById.get(item.id)).filter(Boolean));
  const request = prior.size
    ? Promise.all(prior).then(() => interestScores.resolveVectors(items))
    : interestScores.resolveVectors(items);
  for (const item of items) this._scoringPendingById.set(item.id, request);
  try {
    return await request;
  } finally { for (const item of items) if (this._scoringPendingById.get(item.id) === request) this._scoringPendingById.delete(item.id); }
}
async _resolveLoadedScores() {
  if (this._clearInactiveScoringState()) return;
  let unresolved = Array.from(this._state.items.values()).filter((item) => interestScores.scoreItem(item) === null);
  if (!unresolved.length) { this._refreshProjection(); return; }
  if (this._state.filterEnabled) for (const item of unresolved) { const card = this._state.cards.get(item.id); if (card) card.hidden = true; }
  if (this._state.scoringError) { this._showScoringUnavailable(); return; }
  if (this._scoringPendingById?.size) {
    await this._waitForPendingScoring();
    if (this._clearInactiveScoringState()) return;
    if (this._state.scoringError) { this._showScoringUnavailable(); return; }
    unresolved = Array.from(this._state.items.values()).filter((item) => interestScores.scoreItem(item) === null);
    if (!unresolved.length) {
      this._state.scoringError = false;
      this._refreshProjection();
      if (this._state.done && !this._hasVisibleCards()) this._showFilteredEmptyStatus();
      else if (!this._state.done && !this._hasVisibleCards()) await this._loadMore();
      return;
    }
  }
  try {
    await this._resolveVectorsTracked(unresolved);
    if (this._clearInactiveScoringState()) return;
    const pendingIds = new Set(this._scoringPendingById.keys());
    this._state.scoringError = Array.from(this._state.items.values()).some((item) => interestScores.scoreItem(item) === null && !pendingIds.has(item.id));
    if (this._state.scoringError) this._showScoringUnavailable();
    else {
      this._refreshProjection();
      if (this._state.done && !this._hasVisibleCards()) this._showFilteredEmptyStatus();
      else if (!this._state.done && !this._hasVisibleCards()) await this._loadMore();
    }
  } catch (error) {
    console.error(error);
    if (this._clearInactiveScoringState()) return;
    this._state.scoringError = true;
    this._scoringFailureItems = unresolved;
    this._scoringContinuationItems = unresolved;
    this._showScoringUnavailable();
  }
}

_showScoringUnavailable() {
  this._updateStatus('Articles loaded, but interest scores are unavailable.');
  const refresh = document.createElement('button');
  refresh.className = 'feed-status__action';
  refresh.type = 'button';
  refresh.textContent = '↻';
  refresh.setAttribute('aria-label', 'Refresh');
  refresh.title = 'Refresh';
  refresh.disabled = Boolean(this._retryingScoring);
  refresh.addEventListener('click', () => this._retryScoringVectors());
  this._status.append(refresh);
}

async _retryScoringVectors() {
  if (this._retryingScoring) return;
  if (this._clearInactiveScoringState()) return;
  this._retryingScoring = true;
  const recoveredBatch = this._scoringContinuationItems ?? this._scoringFailureItems ?? [];
  const unresolved = Array.from(this._state.items.values()).filter((item) => interestScores.scoreItem(item) === null);
  this._setBusy(true);
  try {
    await this._resolveVectorsTracked(unresolved);
    if (this._clearInactiveScoringState()) return;
    const pendingIds = new Set(this._scoringPendingById.keys());
    this._state.scoringError = Array.from(this._state.items.values()).some((item) => interestScores.scoreItem(item) === null && !pendingIds.has(item.id));
    this._scoringFailureItems = this._state.scoringError ? Array.from(this._state.items.values()).filter((item) => interestScores.scoreItem(item) === null && !pendingIds.has(item.id)) : [];
    if (!this._state.scoringError) this._refreshProjection();
  } catch (error) {
    console.error(error);
    if (!this._clearInactiveScoringState()) this._state.scoringError = true;
  } finally {
    this._retryingScoring = false;
    this._setBusy(false);
    if (this._state.scoringError) { this._scoringFailureItems = Array.from(this._state.items.values()).filter((item) => interestScores.scoreItem(item) === null); this._showScoringUnavailable(); }
    else {
      this._scoringFailureItems = [];
      this._scoringContinuationItems = null;
      if (this._state.filterEnabled && this._hasInterestProfile() && !this._state.done && recoveredBatch.length && !recoveredBatch.some((item) => !this._state.cards.get(item.id)?.hidden)) await this._loadMore();
      else this._observePagination();
    }
  }
}
      /**
 * @param {unknown} items
 * @returns {unknown}
 */
_appendItems(items) { const fragment = document.createDocumentFragment(); const staged = this._hasInterestProfile() && this._state.filterEnabled && !this._state.permalinkId; for (const item of items) { if (this._state.cards.has(item.id)) continue; this._state.items.set(item.id, item); const card = this._renderItem(item); card.hidden = staged; this._state.cards.set(item.id, card); fragment.append(card); } this.insertBefore(fragment, this._status); }
      /**
 * @param {{type: string, pubId: number}} payload
 * @param {Mindstream_Shared_Api_Feed_Item} item
 * @returns {Promise<unknown>}
 */
async _recordAttention(payload, item) {
  try {
    if (!interestScores.hasScoringVector(item)) {
      this._attentionVectorRequests ??= new Map();
      let pending = this._attentionVectorRequests.get(item.id);
      if (!pending) {
        pending = interestScores.resolveVectors([item]);
        this._attentionVectorRequests.set(item.id, pending);
        void pending.then(() => { if (this._attentionVectorRequests.get(item.id) === pending) this._attentionVectorRequests.delete(item.id); }, () => { if (this._attentionVectorRequests.get(item.id) === pending) this._attentionVectorRequests.delete(item.id); });
      }
      await pending;
    }
    if (!interestScores.hasScoringVector(item)) throw new Error(`Scoring vector is unavailable for publication ${item.id}.`);
    await interestScores.recordAttention(payload, item);
    const status = this._state.cards.get(item.id)?.querySelector('.feed-reading-status');
    if (status) { status.hidden = false; if (status.textContent !== 'Original opened') status.textContent = payload.type === 'source_click' ? 'Original opened' : 'Overview read'; }
    if (this._clearInactiveScoringState()) return;
    try {
      const unresolved = Array.from(this._state.items.values()).filter((entry) => !interestScores.hasScoringVector(entry));
      if (unresolved.length) await this._resolveVectorsTracked(unresolved);
      if (this._clearInactiveScoringState()) return;
      if (Array.from(this._state.items.values()).some((entry) => !interestScores.hasScoringVector(entry))) {
        throw new Error('Scoring vectors are unavailable for the loaded feed projection.');
      }
      interestScores.projectAttention(Array.from(this._state.items.values()));
      this._state.scoringError = false;
      this._refreshProjection();
    } catch (error) {
      if (this._clearInactiveScoringState()) return;
      console.error(error);
      this._state.scoringError = true;
      this._refreshProjection();
      this._showScoringUnavailable();
      return;
    }
  } catch (error) {
    console.error(error);
    this._state.scoringError = true;
    this._updateStatus('Articles loaded, but interest scores are unavailable.');
    throw error;
  }
}
      /**
 * @returns {unknown}
 */
_refreshProjection() {
  if (!this._state.attentionReady) return;
  if (!this._hasInterestProfile()) {
    this._state.resolvedThresholdPercent = 0;
    for (const marker of this._state.markers.values()) {
      marker.root.hidden = true;
      marker.value.hidden = true;
      marker.card.hidden = false;
      marker.card.classList.toggle('feed-card--unscored', true);
    }
    if (this._state.scoringError) this._showScoringUnavailable();
    else if (!this._state.loading) this._updateStatus(this._state.done && this._state.items.size ? 'You’re all caught up.' : '');
    return;
  }

  const allScores = [];
  const unresolved = [];
  for (const [pubId, item] of this._state.items) {
    const score = interestScores.getScore(pubId, item.scoringVectorRevision) ?? interestScores.scoreItem(item);
    if (score === null) unresolved.push(pubId);
    else allScores.push({pubId, score});
  }
  if (unresolved.length) {
    this._state.resolvedThresholdPercent = 0;
    for (const marker of this._state.markers.values()) {
      marker.root.hidden = true;
      marker.value.hidden = true;
      marker.card.classList.toggle('feed-card--unscored', true);
      if (!this._state.filterEnabled) marker.card.hidden = false;
    }
    if (this._state.scoringError) this._showScoringUnavailable();
    return;
  }
  if (!allScores.length) {
    for (const [pubId, marker] of this._state.markers) {
      marker.root.hidden = true;
      marker.value.hidden = true;
      marker.card.hidden = pubId !== this._state.permalinkId && this._hasInterestProfile() && this._state.filterEnabled;
    }
    if (this._state.scoringError) this._showScoringUnavailable();
    else if (!this._state.loading) this._updateStatus(this._state.done && this._state.items.size ? 'You’re all caught up.' : '');
    return;
  }

  const result = this._state.manualThreshold === null
    ? interestIndicator.resolveTopInterestRange(allScores)
    : interestIndicator.resolveTopInterestRangeManual(allScores, this._state.manualThreshold);
  this._state.resolvedThresholdPercent = result.threshold;
  const scoreById = new Map(allScores.map(({pubId, score}) => [pubId, score]));
  for (const [pubId, marker] of this._state.markers) {
    const itemScore = scoreById.get(pubId);
    if (itemScore === undefined) {
      marker.root.hidden = true;
      marker.value.hidden = true;
      marker.card.hidden = this._hasInterestProfile() && this._state.filterEnabled && pubId !== this._state.permalinkId;
      continue;
    }
    marker.root.hidden = !this._hasInterestProfile();
    marker.value.hidden = !this._hasInterestProfile();
    marker.card.classList.toggle('feed-card--unscored', !this._hasInterestProfile());
    const percent = interestIndicator.scoreToPercent(itemScore);
    marker.fill.style.height = `${percent}%`;
    marker.value.textContent = `${percent}%`;
    marker.value.title = 'Match to your reading interests';
    const top = result.topIds.has(pubId);
    marker.root.classList.toggle('interest-marker--top', top);
    marker.value.classList.toggle('interest-marker__value--top', top);
    marker.card.hidden = pubId !== this._state.permalinkId && !interestFilter.shouldShowPublication({
      enabled: this._state.filterEnabled,
      hasInterestProfile: this._hasInterestProfile(),
      score: itemScore,
      thresholdPercent: this._state.resolvedThresholdPercent,
    });
  }
  if (this._loadFailed) this._showLoadFailure();
  else if (this._state.scoringError) this._showScoringUnavailable();
  else if (this._state.done && !this._hasVisibleCards() && this._hasInterestProfile() && this._state.filterEnabled) this._showFilteredEmptyStatus();
  else this._updateStatus('');
}
      /**
 * @returns {unknown}
 */
_render() { const header = document.createElement('section'); header.className = 'feed-header'; const top = document.createElement('div'); top.className = 'feed-header-top'; const text = document.createElement('div'); text.className = 'feed-header-text'; const homeLink = document.createElement('a'); homeLink.className = 'feed-home-link'; homeLink.href = '/'; homeLink.setAttribute('aria-label', 'Return to Mindstream Feed'); const title = document.createElement('h1'); title.className = 'feed-title'; title.textContent = 'Mindstream'; homeLink.append(title); text.append(homeLink); this._identityMenu = document.createElement('mindstream-identity-menu'); this._identityMenu.filterEnabled = this._state.filterEnabled; this._identityMenu.thresholdPercent = this._state.manualThreshold; this._identityMenu.addEventListener('interest-settings-change', (event) => { this._state.manualThreshold = normalizeThreshold(event.detail.thresholdPercent); this._setFilterEnabled(event.detail.filterEnabled); }); const actions = document.createElement('div'); actions.className = 'feed-header-actions'; this._refreshButton = document.createElement('button'); this._refreshButton.type = 'button'; this._refreshButton.className = 'feed-refresh'; const refreshIcon = document.createElement('span'); refreshIcon.className = 'feed-refresh__icon'; refreshIcon.textContent = '↻'; refreshIcon.setAttribute('aria-hidden', 'true'); this._refreshButton.append(refreshIcon); this._refreshButton.setAttribute('aria-label', 'Refresh'); this._refreshButton.title = 'Refresh'; this._refreshButton.addEventListener('click', () => { if (this._state.scoringError && !this._refreshFailed) return this._retryScoringVectors(); return this._refreshFeed(); }); this._filterButton = document.createElement('button'); this._filterButton.type = 'button'; this._filterButton.className = 'feed-filter'; const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); const funnel = document.createElementNS('http://www.w3.org/2000/svg', 'path'); funnel.setAttribute('d', 'M3 4h18l-7 8v7l-4 2v-9z'); this._filterOffMark = document.createElementNS('http://www.w3.org/2000/svg', 'path'); this._filterOffMark.setAttribute('d', 'M3 3l18 18'); svg.append(funnel, this._filterOffMark); this._filterButton.append(svg); this._syncFilterButton(); this._filterButton.addEventListener('click', () => this._setFilterEnabled(!this._state.filterEnabled)); const aboutButton = document.createElement('button'); aboutButton.type = 'button'; aboutButton.className = 'feed-about'; aboutButton.textContent = 'ⓘ'; aboutButton.setAttribute('aria-label', 'About Mindstream'); aboutButton.title = 'About Mindstream'; aboutButton.addEventListener('click', (event) => { event.stopPropagation(); this._identityMenu.openAbout(aboutButton); }); text.prepend(aboutButton); actions.append(this._refreshButton, this._filterButton, this._identityMenu); top.append(text, actions); const note = document.createElement('p'); note.className = 'feed-editorial-note'; note.textContent = 'AI summaries · Check the original for full context'; header.append(top, note); this._status = document.createElement('div'); this._status.className = 'feed-status'; this._status.setAttribute('role', 'status'); this._sentinel = document.createElement('div'); this._sentinel.className = 'feed-sentinel'; this.append(header, this._status, this._sentinel); }
      /**
 * @param {Mindstream_Shared_Api_Feed_Item} item
 * @returns {unknown}
 */
_renderItem(item) { const source = item.sourceCode ? this._state.sources.get(item.sourceCode) : null; const card = document.createElement('article'); card.className = 'feed-card'; card.id = `publication-${item.id}`; const cardHeader = document.createElement('header'); cardHeader.className = 'feed-card-header'; const meta = document.createElement('div'); meta.className = 'feed-meta'; const sourceLink = document.createElement('a'); sourceLink.className = 'feed-source'; sourceLink.href = source?.url || '#'; sourceLink.target = '_blank'; sourceLink.rel = 'noopener noreferrer'; sourceLink.textContent = source?.name || item.sourceCode || 'Unknown source'; const date = document.createElement('div'); date.className = 'feed-date'; date.textContent = this._formatDate(item.publishedAt); meta.append(sourceLink, date); const headerActions = document.createElement('div'); headerActions.className = 'feed-card-actions'; const open = document.createElement('a'); open.className = 'feed-action-link'; open.href = item.url; open.target = '_blank'; open.rel = 'noopener noreferrer'; open.textContent = '↗'; open.setAttribute('aria-label', 'Open original publication'); open.title = 'Open original publication'; open.addEventListener('click', () => this._recordAttention({ type: 'source_click', pubId: item.id }, item).catch(console.error)); const permalink = document.createElement('a'); permalink.className = 'feed-action-link'; permalink.href = new browser.URL(`/?publication=${item.id}`, browser.getLocation().origin).toString(); permalink.textContent = '⌁'; permalink.setAttribute('aria-label', 'Open publication permalink'); permalink.title = 'Open publication permalink'; headerActions.append(open, permalink); cardHeader.append(meta, headerActions); const title = document.createElement('h2'); title.className = 'feed-item-title'; title.textContent = item.title || 'Untitled publication'; const annotation = document.createElement('p'); annotation.className = 'feed-annotation'; annotation.textContent = item.annotation; const content = document.createElement('div'); content.className = 'feed-body-content'; content.append(title, annotation); const marker = document.createElement('div'); marker.className = 'interest-marker'; const fill = document.createElement('div'); fill.className = 'interest-marker__fill'; marker.append(fill); const value = document.createElement('div'); value.className = 'interest-marker__value'; const body = document.createElement('div'); body.className = 'feed-body'; body.append(marker, value, content); const details = document.createElement('details'); details.className = 'feed-details'; details.open = this._state.permalinkId === item.id; const summary = document.createElement('summary'); summary.textContent = 'Read overview'; const overview = document.createElement('p'); overview.textContent = item.overview; const detailsActions = document.createElement('div'); detailsActions.className = 'feed-actions'; const detailsPermalink = document.createElement('a'); detailsPermalink.className = 'feed-action-link'; detailsPermalink.href = permalink.href; detailsPermalink.textContent = '⌁'; detailsPermalink.setAttribute('aria-label', 'Open publication permalink'); detailsPermalink.title = 'Open publication permalink'; const detailsOpen = document.createElement('a'); detailsOpen.className = 'feed-action-link'; detailsOpen.href = item.url; detailsOpen.target = '_blank'; detailsOpen.rel = 'noopener noreferrer'; detailsOpen.textContent = '↗'; detailsOpen.setAttribute('aria-label', 'Open original publication'); detailsOpen.title = 'Open original publication'; detailsOpen.addEventListener('click', () => this._recordAttention({ type: 'source_click', pubId: item.id }, item).catch(console.error)); const close = document.createElement('button'); close.className = 'feed-action-button'; close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label', 'Close overview'); close.title = 'Close overview'; close.addEventListener('click', () => { details.open = false; summary.focus(); }); summary.addEventListener('click', () => { if (!details.open) this._recordAttention({ type: 'overview_open', pubId: item.id }, item).catch(console.error); }); detailsActions.append(detailsPermalink, detailsOpen, close); details.append(summary, overview, detailsActions); const readingStatus = document.createElement('p'); readingStatus.className = 'feed-reading-status'; readingStatus.hidden = true; card.append(cardHeader, body, details, readingStatus); this._state.markers.set(item.id, { card, root: marker, fill, value }); return card; }
      /**
 * @returns {unknown}
 */
_saveSettings() { try { this._state.manualThreshold === null ? storage().removeItem('mindstream:threshold') : storage().setItem('mindstream:threshold', String(this._state.manualThreshold)); storage().setItem('mindstream:interestFilterEnabled', String(this._state.filterEnabled)); storage().removeItem('mindstream:interestFilterThreshold'); } catch {} }
      /**
 * @returns {unknown}
 */
_showFilteredEmptyStatus() { this._status.textContent = `No publications match your interests at ${Math.round(this._state.resolvedThresholdPercent)}% or above.`; const button = document.createElement('button'); button.className = 'feed-status__action'; button.type = 'button'; button.textContent = '◉'; button.setAttribute('aria-label', 'Show all publications'); button.title = 'Show all publications'; button.addEventListener('click', () => { this._setFilterEnabled(false); }); this._status.append(button); this._status.hidden = false; }
      /**
 * @param {unknown} text
 * @returns {unknown}
 */
_updateStatus(text) { this._status.textContent = text; this._status.hidden = !text; }
    };
  }
}

export const __deps__ = Object.freeze({
  default: {
    browser: 'Mindstream_Web_Platform_Browser$',
    feedTransport: 'Mindstream_Web_Transport_Feed$',
    interestFilter: 'Mindstream_Web_InterestFilter$',
    interestIndicator: 'Mindstream_Web_InterestIndicator$',
    interestScores: 'Mindstream_Web_InterestScore$',
  },
});
