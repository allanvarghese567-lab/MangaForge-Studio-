import { useMemo, useState } from 'react';
import { Download, Layers3, WandSparkles, Lock, Unlock, RotateCcw, Sparkles, PanelTop, SlidersHorizontal } from 'lucide-react';

type Principle = {
  id: string; name: string; description: string; enabled: boolean;
  locked: boolean; value: number; unit: string;
};
type Panel = {
  id: number; title: string; shot: string; composition: string;
  action: string; elements: string[];
};

const recommended: Record<string, number> = {
  parallax:62, perspective:74, arcs:48, staging:82, silhouette:88,
  light:86, celShading:76, negativeSpace:58, scale:64, spiral:42, colorContrast:80
};

const initialPrinciples: Principle[] = [
  {id:'parallax',name:'Parallax',description:'Depth separation and layer movement',enabled:true,locked:false,value:62,unit:'%'},
  {id:'perspective',name:'Perspective',description:'Camera angle, vanishing point and depth',enabled:true,locked:false,value:74,unit:'%'},
  {id:'arcs',name:'Arcs',description:'Motion curve and character trajectory',enabled:true,locked:false,value:48,unit:'%'},
  {id:'staging',name:'Staging',description:'Subject position, focal point and framing',enabled:true,locked:false,value:82,unit:'%'},
  {id:'silhouette',name:'Silhouette',description:'Pose readability and shape separation',enabled:true,locked:false,value:88,unit:'%'},
  {id:'light',name:'Light',description:'Direction, intensity and softness',enabled:true,locked:false,value:86,unit:'%'},
  {id:'celShading',name:'Cel shading',description:'Shadow levels and edge sharpness',enabled:true,locked:false,value:76,unit:'%'},
  {id:'negativeSpace',name:'Negative space',description:'Spacing and subject placement',enabled:true,locked:false,value:58,unit:'%'},
  {id:'scale',name:'Scale',description:'Character size and object proportions',enabled:true,locked:false,value:64,unit:'%'},
  {id:'spiral',name:'The spiral',description:'Spiral guide and focal alignment',enabled:true,locked:false,value:42,unit:'%'},
  {id:'colorContrast',name:'Color contrast',description:'Hue, saturation and brightness contrast',enabled:true,locked:false,value:80,unit:'%'}
];

const initialPanels: Panel[] = [
  {id:1,title:'A city holding its breath',shot:'Low-angle establishing shot',composition:'Boy placed on the right third; street lines converge behind him.',action:'He stands alone as rain falls around him.',elements:['Boy silhouette','Tokyo street','Rain streaks','Distant signs']},
  {id:2,title:'The wind shifts',shot:'Medium low-angle shot',composition:'Boy centered, umbrella entering from left.',action:'A hand offers an umbrella; rain intensifies.',elements:['Boy','Umbrella','Hand','Rain']},
  {id:3,title:'Shared cover',shot:'Two-shot medium',composition:'Both figures under umbrella; city soft-focus background.',action:'They walk together under the umbrella.',elements:['Boy','Girl','Umbrella','Street']},
  {id:4,title:'Quiet conversation',shot:'Close-up over-shoulder',composition:'Faces framed tightly; rain droplets on lens.',action:'They exchange a few words.',elements:['Faces','Umbrella edge','Rain drops']},
  {id:5,title:'The crossing',shot:'Wide tracking shot',composition:'Figures cross the street; traffic lights glow.',action:'They cross at the light together.',elements:['Crosswalk','Traffic light','Umbrella','City glow']},
  {id:6,title:'Parting glance',shot:'Low angle parting shot',composition:'Boy looks back; girl continues walking.',action:'They separate at the corner.',elements:['Boy','Girl silhouette','Street corner','Rain']}
];

export default function App() {
  const [prompt, setPrompt] = useState('A quiet rainy night in Tokyo. A boy stands alone on a neon-lit street until a girl offers him an umbrella.');
  const [style, setStyle] = useState('shonen');
  const [layout, setLayout] = useState('cinematic');
  const [principles, setPrinciples] = useState(initialPrinciples);
  const [panels, setPanels] = useState(initialPanels);
  const [selected, setSelected] = useState(1);
  const [parallel, setParallel] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);

  const scenePlan = useMemo(() => ({
    prompt, style, layout,
    principles: principles.filter(p => p.enabled).map(p => ({ id: p.id, name: p.name, value: p.value, locked: p.locked })),
    panels: panels.map(p => ({ id: p.id, title: p.title, shot: p.shot, composition: p.composition, action: p.action, elements: p.elements }))
  }), [prompt, style, layout, principles, panels]);

  const updatePrinciple = (id: string, patch: Partial<Principle>) => {
    setPrinciples(prev => prev.map(p => {
      if (p.id !== id) return p;
      if (p.locked && ("value" in patch)) return p;
      return { ...p, ...patch };
    }));
    if (parallel && "value" in patch) {
      setPrinciples(prev => prev.map(p => p.locked || p.id === id ? p : { ...p, value: Number(patch.value) }));
    }
  };

  const updatePanel = (id: number, field: keyof Panel, value: string | string[]) => {
    setPanels(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const applyRecommended = () => {
    setPrinciples(prev => prev.map(p => p.locked ? p : { ...p, value: recommended[p.id] ?? p.value, enabled: true }));
  };

  const reset = () => {
    setPrinciples(initialPrinciples);
    setParallel(false);
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(scenePlan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'mangaforge-scene-plan.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const selectedPanel = panels.find(p => p.id === selected)!;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><Layers3 size={18}/><span>MangaForge Studio</span><em>0.2</em></div>
        <div className="top-actions">
          <button className="secondary" onClick={() => setJsonOpen(v => !v)}><PanelTop size={14}/> {jsonOpen ? 'Hide' : 'Show'} JSON</button>
          <button className="primary" onClick={downloadJson}><Download size={14}/> Export JSON</button>
        </div>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">SCENE PLANNING PROTOTYPE</p>
          <h1>Editable manga storyboard<br/>with animation principles</h1>
          <p className="lede">Plan shots, compositions and visual rules before any drawing engine is connected. This is a frontend prototype — not the full MangaForge SaaS.</p>
        </div>
        <div className="intro-chip">Geometry-first · CSS placeholders · Local demo values</div>
      </section>

      <main className="workspace">
        <div className="prompt-card surface">
          <label>Scene prompt</label>
          <div className="input-row">
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={3}/>
            <div className="selects">
              <label>Style<select value={style} onChange={e => setStyle(e.target.value)}><option value="shonen">Shonen</option><option value="seinen">Seinen</option><option value="shojo">Shojo</option><option value="kodomo">Kodomo</option></select></label>
              <label>Layout<select value={layout} onChange={e => setLayout(e.target.value)}><option value="cinematic">Cinematic</option><option value="manga-page">Manga page</option><option value="vertical">Vertical</option></select></label>
            </div>
          </div>
          <div className="prompt-footer">
            <span>Editable descriptions drive the scene-plan JSON. Artwork remains schematic.</span>
          </div>
        </div>

        <div className="main-grid">
          <div className="left-column">
            <div className="section-head"><div><span className="eyebrow">STORYBOARD</span><h2>Six-panel sequence</h2></div></div>
            <div className="storyboard">
              {panels.map(p => (
                <button key={p.id} className={`panel ${selected === p.id ? 'active' : ''}`} onClick={() => setSelected(p.id)}>
                  <div className="panel-art"><span className="panel-num">{String(p.id).padStart(2,'0')}</span><div className="schematic"/></div>
                  <strong>{p.title}</strong>
                  <small>{p.shot}</small>
                </button>
              ))}
            </div>

            <div className="surface editor">
              <div className="section-head"><div><span className="eyebrow">SELECTED PANEL</span><h2>{selectedPanel.title}</h2></div></div>
              <div className="fields">
                <label>Shot type<input value={selectedPanel.shot} onChange={e => updatePanel(selected, 'shot', e.target.value)}/></label>
                <label>Composition<textarea value={selectedPanel.composition} onChange={e => updatePanel(selected, 'composition', e.target.value)} rows={2}/></label>
                <label>Action<textarea value={selectedPanel.action} onChange={e => updatePanel(selected, 'action', e.target.value)} rows={2}/></label>
                <label>Elements<input value={selectedPanel.elements.join(', ')} onChange={e => updatePanel(selected, 'elements', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}/></label>
              </div>
            </div>

            {jsonOpen && (
              <div className="surface">
                <div className="section-head"><div><span className="eyebrow">SCENE PLAN</span><h2>JSON export</h2></div></div>
                <pre className="json-preview">{JSON.stringify(scenePlan, null, 2)}</pre>
              </div>
            )}
          </div>

          <aside className="right-column">
            <div className="section-head"><div><span className="eyebrow">VISUAL DIRECTION</span><h2>Animation principles</h2></div><SlidersHorizontal size={18}/></div>
            <div className="surface principle-tools">
              <div className="parallel-row"><div><strong>Parallel adjustments</strong><small>{parallel ? 'Parallel editing mode enabled' : 'Adjustments remain independent'}</small></div><button className={`switch ${parallel ? 'on' : ''}`} onClick={() => setParallel(v => !v)} aria-label="Toggle parallel adjustments"><i/></button></div>
              <div className="tool-actions"><button className="secondary" onClick={applyRecommended}><WandSparkles size={14}/> AI recommended*</button><button className="secondary" onClick={reset}><RotateCcw size={14}/> Reset</button></div>
              <p className="helper">*Demo recommendation values, not a live AI call. Manual values are preserved unless you apply recommendations. Locked principles are protected.</p>
            </div>
            <div className="principle-list">
              {principles.map((p, i) => (
                <div className={`surface principle ${!p.enabled ? 'disabled' : ''}`} key={p.id}>
                  <div className="principle-top">
                    <div className="principle-index">{String(i + 1).padStart(2, '0')}</div>
                    <div className="principle-name"><strong>{p.name}</strong><small>{p.description}</small></div>
                    <button className={`icon-button ${p.enabled ? 'selected' : ''}`} onClick={() => setPrinciples(prev => prev.map(x => x.id === p.id ? { ...x, enabled: !x.enabled } : x))} title={p.enabled ? 'Disable' : 'Enable'}><span className="enable-dot"/></button>
                    <button className="icon-button" onClick={() => setPrinciples(prev => prev.map(x => x.id === p.id ? { ...x, locked: !x.locked } : x))} title={p.locked ? 'Unlock' : 'Lock'}>{p.locked ? <Lock size={14}/> : <Unlock size={14}/>}</button>
                  </div>
                  <div className="range-row"><input type="range" min="0" max="100" value={p.value} disabled={!p.enabled || p.locked} onChange={e => updatePrinciple(p.id, { value: Number(e.target.value) })}/><output>{p.value}{p.unit}</output></div>
                </div>
              ))}
            </div>
            <div className="qa-card"><div className="qa-icon"><Sparkles size={17}/></div><div><strong>Visual QA checklist</strong><p>Check focal clarity, readable silhouettes, consistent depth, lighting continuity and character proportions before approving a frame.</p></div></div>
          </aside>
        </div>
      </main>
      <footer><span>MANGAFORGE STUDIO <b>·</b> PROTOTYPE 0.2</span><span>Editable scene plan · No raster artwork generated</span></footer>
    </div>
  );
}
