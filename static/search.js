(() => {
  const form = document.querySelector('.search form');
  const input = form.elements.q;
  const status = document.querySelector('.search [role=status]');
  const results = document.getElementById('results');
  const pages = JSON.parse(document.getElementById('search-index').textContent);
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const compact = text => normalize(text).replaceAll(' ', '');
  for (const page of pages) {
    page.name = compact(page.title);
    page.topics = compact(page.tags.join(' '));
    page.words = normalize(page.title + ' ' + page.tags.join(' ') + ' ' + page.summary + ' ' + page.text);
  }

  function snippet(page, terms) {
    const lower = page.text.toLowerCase();
    const hit = terms.map(word => lower.indexOf(word)).find(i => i >= 0);
    const text = hit == null ? page.summary || page.text : page.text;
    let start = Math.max(0, (hit || 0) - 65);
    if (start) start = text.lastIndexOf(' ', start) + 1 || start;
    return (start ? '…' : '') + text.slice(start, start + 195).trim() + (text.length > start + 195 ? '…' : '');
  }

  function render() {
    const query = normalize(input.value);
    const terms = [...new Set(query.split(' '))];
    const matches = [];
    for (const page of pages) {
      if (query && !terms.every(t => page.words.includes(t) || page.name.includes(t) || page.topics.includes(t))) continue;
      let score = query && page.name.includes(compact(query)) ? 50 : 0;
      for (const term of terms) {
        if (page.name.includes(term)) score += 10;
        if (page.topics.includes(term)) score += 5;
      }
      matches.push({page, score});
    }
    matches.sort((a, b) => b.score - a.score);
    status.textContent = !query ? 'Recent posts' : !matches.length ? 'No matches. Try a different title, tag or keyword.'
      : matches.length + (matches.length === 1 ? ' result' : ' results');
    results.replaceChildren();
    const highlight = query ? new RegExp('(' + terms.join('|') + ')', 'gi') : null;
    for (const {page} of query ? matches : matches.filter(m => m.page.section === 'posts').slice(0, 5)) {
      const link = document.createElement('a');
      link.href = page.url;
      const meta = document.createElement('small');
      meta.textContent = [page.label, ...page.tags].join(' · ');
      const heading = document.createElement('h2');
      heading.textContent = page.title;
      const excerpt = document.createElement('p');
      const text = query ? snippet(page, terms) : (page.summary || page.text).slice(0, 160);
      if (!highlight) excerpt.textContent = text;
      else text.split(highlight).forEach((part, i) => {
        if (i % 2 === 0) excerpt.append(part);
        else {
          const mark = document.createElement('mark');
          mark.textContent = part;
          excerpt.append(mark);
        }
      });
      link.append(meta, heading, excerpt);
      results.append(link);
    }
  }
  function search() {
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set('q', input.value.trim());
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    render();
  }
  form.onsubmit = event => { event.preventDefault(); search(); };
  input.oninput = search;
  input.value = new URLSearchParams(location.search).get('q')?.slice(0, 150) || '';
  render();
})();
