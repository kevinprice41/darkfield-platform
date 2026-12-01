// Each published document and its graph edges share an immutable package revision.
const productRecords = (() => {
  const key = 'red-rover-intake-product-records-v1';
  let packages = [];
  let persistent = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) packages = saved;
  } catch { persistent = false; }

  function render() {
    for (const panel of document.querySelectorAll('[data-product-records]')) {
      const stage = panel.dataset.openFolder || panel.dataset.productRecords;
      const folders=document.createElement('nav');
      folders.setAttribute('aria-label','Product repository folders');
      for (const [id,name] of [['product-design','Product Design'],['software-architecture','Software Architecture']]) {
        const button=document.createElement('button');
        button.textContent=name;button.setAttribute('aria-pressed',String(id===stage));
        button.onclick=()=>{panel.dataset.openFolder=id;render();};
        folders.append(button);
      }
      const history = packages.filter(item => item.stage === stage);
      const title = document.createElement('h3');
      title.textContent = 'Document repository + knowledge graph';
      const path = document.createElement('code');
      path.textContent = 'products/intake-recovery/' + stage + '/';
      panel.replaceChildren(title,folders,path);
      if (!history.length) {
        const help = document.createElement('p');
        help.textContent = stage === 'product-design'
          ? 'Approve the design to file its six artifacts and link the flow to requirements and component versions.'
          : 'Issue the package to file its six documents and link architecture decisions, contracts and build tasks.';
        panel.append(help);
      }
      for (const item of history.slice().reverse()) {
        const folder = document.createElement('details'), summary = document.createElement('summary');
        folder.open = item === history.at(-1);
        summary.textContent = 'v'+item.rev+' / '+item.files.length+' documents';
        folder.append(summary);
        for (const [name,rows] of item.files) {
          const file=document.createElement('details'), label=document.createElement('summary'), body=document.createElement('dl');
          label.textContent=name;
          for (const [field,value] of rows) {
            const term=document.createElement('dt'), detail=document.createElement('dd');
            term.textContent=field;detail.textContent=value;body.append(term,detail);
          }
          file.append(label,body);folder.append(file);
        }
        const edges=document.createElement('ul');
        for (const [from,rel,to] of item.edges) {
          const edge=document.createElement('li');edge.textContent=from+' → '+rel+' → '+to;edges.append(edge);
        }
        folder.append(edges);panel.append(folder);
      }
      if (!persistent) panel.append(' Browser storage unavailable · session copy.');
    }
  }

  function save(stage,files,edges) {
    const rev=packages.filter(item=>item.stage===stage).length+1;
    packages.push({stage,rev,files,edges});
    try { localStorage.setItem(key,JSON.stringify(packages)); } catch { persistent=false; }
    for (const panel of document.querySelectorAll('[data-product-records]')) panel.dataset.openFolder=panel.dataset.productRecords;
    render();
    document.dispatchEvent(new Event('product-records-saved'));
    return stage+'/v'+rev;
  }
  render();
  return {save, list: () => structuredClone(packages)};
})();
