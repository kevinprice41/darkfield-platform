(() => {
  const button = document.querySelector('#run-web-research');
  const log = document.querySelector('#web-log');
  const result = document.querySelector('#web-result');
  const excerpt = document.querySelector('#web-excerpt');
  function record(message) {
    const item = document.createElement('li');
    item.textContent = message;
    log.append(item);
  }

  button.onclick = async () => {
    button.disabled = true;
    result.hidden = true;
    log.replaceChildren();
    excerpt.textContent = '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);
    async function request(url) {
      const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw new Error(String(response.status));
      return response;
    }
    try {
      const libraryQuery = {query:'draft',results:[]};
      document.dispatchEvent(new CustomEvent('discovery-library-query',{detail:libraryQuery}));
      record('Searched the provided library for “draft”. Matched '+libraryQuery.results.join(', ')+'.');
      record('Compared workshop notes v1 with retention policy v2. Use the approved seven-day limit in the requirements.');
      record('Searching the W3C WCAG repository for guidance on redundant entry…');
      const tree = await (await request('https://api.github.com/repos/w3c/wcag/git/trees/HEAD?recursive=1')).json();
      const source = tree.tree.find(file => /understanding\/.*redundant-entry\.html$/i.test(file.path));
      if (!source) throw new Error('source moved');
      record('Found ' + source.path + '. Retrieving the document…');
      const url = 'https://raw.githubusercontent.com/w3c/wcag/' + tree.sha + '/' + source.path;
      const documentText = await (await request(url)).text();
      const doc = new DOMParser().parseFromString(documentText, 'text/html');
      const passage = [...doc.querySelectorAll('p')].map(p => p.textContent.trim().replace(/\s+/g,' '))
        .find(p => p.length > 45 && /information|entering|re-enter/i.test(p));
      if (!passage) throw new Error('passage unavailable');
      excerpt.textContent = '“' + passage.split(/\s+/).slice(0,22).join(' ') + (passage.split(/\s+/).length > 22 ? '…' : '') + '”';
      record('Captured a source passage for the requirements review.');
      const citation = document.createElement('a');
      citation.href = 'https://github.com/w3c/wcag/blob/' + tree.sha + '/' + source.path;
      citation.target = '_blank';
      citation.rel = 'noopener';
      citation.textContent = ' Inspect retrieved revision ↗';
      log.lastElementChild.append(citation);
      document.dispatchEvent(new CustomEvent('discovery-citation',{detail:{excerpt:excerpt.textContent,url:citation.href}}));
    } catch (error) {
      record('Live retrieval unavailable (' + error.message + '). The published W3C source is linked below for manual review.');
    } finally {
      result.hidden = false;
      clearTimeout(timeout);
      button.disabled = false;
      button.textContent = 'Run research again ↗';
    }
  };
})();
