import React, {createContext, lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState} from 'react';
import { Icon, Lamp, Ornament } from './design';
import { books } from './books';
import { contribution, paths, resolvePage } from './routes';
import { remember, startAnalytics, request, startCheckout } from './service';
import studyArt from './assets/study.webp';
import narration from './assets/mothers-warning.mp3';
import ambience from './assets/forest-at-dusk.mp3';
import './store.css';

const Checkout = lazy(() => import('../components/EmbeddedCheckoutPanel'));
const Site=createContext(null);
const names={home:'Stories by Dy’on Lindsey',study:'The study',library:'My library'};
const silent=()=>{};
const money=cents=>'$'+(cents/100).toFixed(2);

function Link({to,children,className='',onClick,...rest}){
  const {go,standalone}=useContext(Site);
  return <a href={standalone?'#'+to:paths[to]} className={className} onClick={e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0) return;
    e.preventDefault(); onClick?.(); go(to);
  }} {...rest}>{children}</a>;
}
function Wordmark(){
  return <Link to="home" className="wordmark" aria-label="Fogbound V home"><Lamp/><span>Fogbound <b>V</b></span></Link>;
}
function Header(){
  const {page,playing,toggleSound}=useContext(Site);
  const [menu,setMenu]=useState(false);
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape')setMenu(false)};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[]);
  function browse(){
    setMenu(false);
    document.getElementById('stories')?.scrollIntoView({block:'start'});
  }
  return <header className={'mast wrap '+(menu?'expanded':'')}>
    <Wordmark/>
    <nav aria-label="Main navigation" id="menu">
      {page==='home'?<button className="active" onClick={browse}>Stories</button>:<Link to="home">Stories</Link>}
      <Link to="study">Explore the cabin</Link>
      <Link to="library" className={page==='library'?'active':''}><Icon name="shelf" size={17}/> My library</Link>
    </nav>
    <div className="toggles">
      <button className="round" aria-pressed={playing} aria-label={playing?'Mute forest sounds':'Play forest sounds'} title={playing?'Mute forest sounds':'Play forest sounds'} onClick={toggleSound}>
        <Icon name={playing?'sound':'mute'} size={18}/>
      </button>
      <button className="menu-toggle" aria-label={menu?'Close menu':'Open menu'} aria-expanded={menu} aria-controls="menu" onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'} size={24}/></button>
    </div>
  </header>;
}
function Footer(){
  return <footer className="foot wrap"><span>© Dy’on Lindsey</span><Link to="home">All stories</Link><Link to="library">Restore purchases</Link></footer>;
}
function Time({book}){
  return <span className="time"><Icon name="clock" size={16}/>{book.time}</span>;
}
function Home(){
  const {owned}=useContext(Site);
  return <>
    <main>
      <div className="hero">
        <img src={books.ben.image} alt="" fetchpriority="high"/>
        <div className="wrap">
          <div className="kicker flourish">Free short story</div>
          <h1>Ben’s <em>Story</em></h1>
          <p>{books.ben.hook}</p>
          <div className="hero-cta"><Link to="ben" className="gold"><Icon name="book"/>Read for free</Link><Time book={books.ben}/></div>
        </div>
      </div>
      <div className="wrap shelf" id="stories">
        <div className="section-heading"><h2>More stories</h2><i/></div>
        <div className="row">
          {['fog','nested','west'].map(k=>{
            const book=books[k], has=owned.includes(book.id);
            return <Link key={k} to={has?'library':k} className="cover">
              <div className="art"><img src={book.image} alt=""/></div>
              <div className="kicker"><Icon name={k==='fog'?'headphones':'book'} size={17}/>{book.format}</div>
              <h3>{book.title}</h3>
              <p>{book.hook}</p>
              <span className="inline">{has?'Open in my library':k==='nested'?'Read for free':k==='fog'?'Try a free sample':'Preview the collection'}</span>
              <span className="fine">{has?'Purchased':k==='nested'?book.time:k==='fog'?'From $1':'$4.99'}</span>
            </Link>;
          })}
        </div>
        <Link to="study" className="cabin">
          <img src={studyArt} alt="" loading="lazy"/>
          <div><div className="kicker flourish">The world of Fogbound V</div>
          <h2>Explore the cabin</h2>
          <p>Open the journal, put a record on, or step into the fog.</p>
          <span className="outline"><Icon name="door"/>Enter the cabin</span></div>
        </Link>
      </div>
    </main>
    <Footer/>
  </>;
}

function StudyPreview(){
  const [door,setDoor]=useState(false);
  const {toggleSound,playing}=useContext(Site);
  return <main className="study"><img src={door?books.ben.image:studyArt} alt=""/><section className="wrap">
    <div className="kicker flourish">Private preview</div><h1>{door?'The forest':'The cabin'}</h1>
    <p>This is a scene preview. The original interactive cabin and forest stay on the main site.</p>
    <div className="study-links">
      <button className="outline" onClick={()=>setDoor(!door)}><Icon name="door"/>{door?'Return to the cabin':'Enter the forest'}</button>
      <button className="outline" onClick={toggleSound}><Icon name={playing?'mute':'sound'}/>{playing?'Mute':'Play'} forest sounds</button>
      <Link to={door?'ben':'fog'} className="gold"><Icon name="book"/>{door?'Read Ben’s Story':'What Lies in the Fog'}</Link>
    </div>
  </section></main>;
}

function useSeen(ref,fn){
  const handler=useRef(fn);
  handler.current=fn;
  useEffect(()=>{
    const element=ref.current;
    if(!element||!window.IntersectionObserver)return;
    let done=false;
    const observer=new IntersectionObserver(([entry])=>{
      if(!done && document.visibilityState==='visible' && entry.isIntersecting && entry.intersectionRatio>=0.5){
        done=true;observer.disconnect();handler.current();
      }
    },{threshold:0.5});
    const observe=()=>{observer.disconnect();if(!done && document.visibilityState==='visible')observer.observe(element)};
    document.addEventListener('visibilitychange',observe);
    observe();
    return ()=>{observer.disconnect();document.removeEventListener('visibilitychange',observe)};
  },[]);
}
function Paragraphs({text,last}){
  return text.map((p,i)=>p==='§'?<Ornament key={i}/>:<p key={i} ref={i===text.length-1?last:null}>{p}</p>);
}
function Reader({id}){
  const {metric,go}=useContext(Site), book=books[id];
  const article=useRef(),last=useRef(),progress=useRef();
  const [day,setDay]=useState(()=>remember.get('mode')==='day');
  const [size,setSize]=useState(()=>Number(remember.get('size'))||0);
  const [saved,setSaved]=useState(()=>Number(remember.get(id))||0);
  useSeen(last,()=>metric(id+'_end'));
  useEffect(()=>{
    let active=false;
    const opened=()=>{
      if(active||document.visibilityState!=='visible'||document.prerendering)return;
      active=true;metric(id+'_start');
    };
    opened();
    document.addEventListener('visibilitychange',opened);
    document.addEventListener('prerenderingchange',opened);
    return ()=>{document.removeEventListener('visibilitychange',opened);document.removeEventListener('prerenderingchange',opened)};
  },[]);
  useLayoutEffect(()=>{
    let timer;
    const update=()=>{
      if(!article.current)return;
      const rect=article.current.getBoundingClientRect();
      const value=Math.min(1,Math.max(0,(innerHeight-rect.top)/rect.height));
      progress.current.style.transform='scaleX('+value+')';
      if(window.scrollY>180){
        setSaved(0);
        const pos=Math.max(0,(80-rect.top)/rect.height);
        clearTimeout(timer);
        timer=setTimeout(()=>remember.set(id,value>=.995?0:pos),180);
      }
    };
    update(); window.addEventListener('scroll',update,{passive:true}); window.addEventListener('resize',update);
    return ()=>{clearTimeout(timer);window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};
  },[size]);
  function resize(){
    const rect=article.current.getBoundingClientRect(), ratio=(80-rect.top)/rect.height;
    const n=size>=2?-1:size+1;setSize(n); remember.set('size',n);
    if(ratio>0&&ratio<1)requestAnimationFrame(()=>window.scrollTo(0,article.current.offsetTop+ratio*article.current.offsetHeight-80));
  }
  return <main className={'reader '+(day?'day':'')} style={{'--scale':1+size*0.13}}>
    <div className="tools"><div>
      <button className="back" onClick={()=>go('home')}><Icon name="book" size={18}/>Stories</button>
      <span>{book.title}</span>
      <button onClick={resize} aria-label="Change text size">Aa</button>
      <button onClick={()=>{setDay(!day);remember.set('mode',day?'night':'day')}} aria-label={day?'Use night mode':'Use day mode'}><Icon name={day?'moon':'sun'}/></button>
    </div><i ref={progress}/></div>
    <header className="reader-heading">
      <img alt="" src={book.lead}/>
      <div className="measure"><div className="kicker">Fogbound V &nbsp; / &nbsp; Short story</div>
      <h1>{book.title}</h1><div className="author">By Dy’on Lindsey <Time book={book}/></div>
      {saved>0.04 && <button className="resume" onClick={()=>{window.scrollTo(0,article.current.offsetTop+saved*article.current.offsetHeight-80);setSaved(0)}}>Resume where you left off</button>}</div>
    </header>
    <article ref={article} className="prose measure">
      <Paragraphs text={book.text} last={last}/>
      <Ornament/>
    </article>
    <Offer id={book.next} source={id}/>
    <Footer/>
  </main>;
}

function Narration({onPlay}){
  const {mute}=useContext(Site);
  const audio=useRef();
  const [playing,setPlaying]=useState(false), [elapsed,setElapsed]=useState(0), [error,setError]=useState(false);
  const end=129;
  function toggle(){
    const el=audio.current;
    if(!el.paused){el.pause();return;}
    mute();
    if(el.ended)el.currentTime=0;
    el.play().catch(()=>setError(true));
  }
  return <div className="audio-sample">
    <audio ref={audio} src={narration} preload="none" onPlaying={()=>{setPlaying(true);onPlay()}} onPause={()=>setPlaying(false)}
      onTimeUpdate={()=>{
        const player=audio.current; if(!player)return;
        setElapsed(Math.min(1,Math.max(0,player.currentTime/end)));

      }} onError={()=>setError(true)}/>
    {error?<p role="status">Audio unavailable. You can still read the story below.</p>:
    <button className="sample-button" onClick={toggle}><Icon name={playing?'pause':'play'} size={16}/>
      {playing?'Pause':elapsed>0&&elapsed<0.999?'Resume':'Listen to'} A Mother’s Warning <small>2:09</small>
      <i style={{transform:'scaleX('+elapsed+')'}}/></button>}
  </div>;
}
function Offer({id,source}){
  const book=books[id], fog=id==='fog';
  const {owned,metric,order,access}=useContext(Site);
  const [amount,setAmount]=useState('4.99'), [edit,setEdit]=useState(false), [excerpt,setExcerpt]=useState(false);
  const amountInput=useRef(), heading=useRef(), opened=useRef(new Set());
  const cents=fog?contribution(amount):499;
  const has=owned.includes(book.id);
  useSeen(heading,()=>metric(id+'_offer',book.id));
  const once=(key)=>{
    if(!opened.current.has(key)){opened.current.add(key);metric(key,book.id)}
  };
  function acted(action){
    if(source==='ben')once('ben_continue');
    if(source)once(source+'_'+action);
    if(action==='audio')once('what_lies_audio_preview_play');
  }
  const orderLink=has?<Link to="library" className="gold"><Icon name="shelf"/>Open in my library</Link>:
    <button type="button" className="gold purchase" disabled={!cents||access==='checking'} onClick={()=>{
      if(source==='ben')once('ben_continue');
      order(id,amount,source);
    }}>{access==='checking'?'Checking library…':(fog?'Get audiobook + PDF':'Get the collection')+(cents?' · '+money(cents):'')}</button>;
  return <section className={'offer '+(source?'follow':'direct')}>
    {source&&<div className="section-heading next-heading"><h2>{source==='ben'?'More from the forest':'Ride on with J and Kelly'}</h2><i/></div>}
    <div className="offer-body">
      <div className="jacket"><img src={book.image} alt=""/></div>
      <div className="details">
        <div className="kicker"><Icon name={fog?'headphones':'book'} size={18}/>{book.format}</div>
        {source?<h2 ref={heading}>{book.title}</h2>:<h1 ref={heading}>{book.title}</h1>}
        <p className="blurb">{book.hook}</p>
        {book.scene&&<p className="blurb">{book.scene}</p>}
        {fog&&!has&&<Narration onPlay={()=>acted('audio')}/>}
        <button className="try" aria-expanded={excerpt} onClick={()=>{
          if(!excerpt)acted('sample');
          setExcerpt(!excerpt);
          if(!excerpt)requestAnimationFrame(()=>{
            const section=document.getElementById('excerpt');
            section?.focus({preventScroll:true});section?.scrollIntoView({block:'start'});
          });
        }}><Icon name="book" size={17}/>{excerpt?'Close sample':fog?'Read A Mother’s Warning free':'Read the opening free'}</button>
        <p className="contents">{book.contents}</p>
        {fog&&!has&&<div className="price">
          {edit?<><label htmlFor="price">Your price ($1–$100)</label>
            <div><span>$</span><input ref={amountInput} value={amount} onChange={e=>setAmount(e.target.value)} id="price" inputMode="decimal" autoComplete="off" aria-invalid={!cents} maxLength={6}/></div>
            <button className="inline" onClick={()=>{setAmount('4.99');setEdit(false)}}>Reset</button></>:
            <><span>$4.99 suggested</span><button className="inline" onClick={()=>{setEdit(true);requestAnimationFrame(()=>{amountInput.current?.focus();amountInput.current?.select()})}}>Choose your price from $1</button></>}
        </div>}
        {!cents&&<p className="error" role="alert">Enter $1 to $100 with up to two decimal places.</p>}
        {orderLink}
        {!has&&<div className="note"><Icon name="lock" size={14}/>One-time purchase · Files delivered by email</div>}
        {access==='error'&&<p className="access-note">Couldn’t check your library. Already purchased? <Link to="library" className="inline">Restore access</Link></p>}
      </div>
    </div>
    {excerpt&&<div id="excerpt" tabIndex="-1" className="measure">
      <div className="kicker">{fog?'From What Lies in the Fog':'Opening excerpt'} · {book.time}</div>
      <h2>{book.sample}</h2>
      <div className="prose"><Paragraphs text={book.text}/></div><Ornament/>
      <div className="sample-end">{orderLink}<button className="inline" onClick={()=>{setExcerpt(false);heading.current?.scrollIntoView({block:'center'})}}>Back to the book</button></div>
    </div>}
    {source&&<p className="next-free"><Link className="inline" to={source==='ben'?'nested':'ben'}>Read {source==='ben'?'Nested Dolls':'Ben’s Story'} for free</Link></p>}
  </section>;
}
function Library(){
  const {live,owned,access,notice}=useContext(Site);
  const [status,setStatus]=useState('');
  const [email,setEmail]=useState('');
  async function restore(e){
    e.preventDefault();if(!live||status==='sending')return;
    setStatus('sending');
    try{await request('archive-restore',{email:email.trim()});setStatus('sent');setEmail('')}catch{setStatus('error')}
  }
  return <main className="library measure">
    <div className="kicker flourish">Fogbound V</div><h1>My library</h1>
    {notice&&<p role="status">{notice}</p>}
    {access==='checking'?<p>Checking your purchases…</p>:access==='error'?<p role="status">We couldn’t verify your purchases. Check your receipt or restore access below before buying again.</p>:
      !owned.length&&<p>{live?'No purchases are linked to this browser yet.':'In the private preview, you can try a sample order and see how a book appears here.'}</p>}
    {['fog','west'].filter(k=>owned.includes(books[k].id)).map(k=>{
      const b=books[k];
      return <section key={k} className="owned">
        <img src={b.image} alt=""/><div><h2>{b.title}</h2><p>{b.format}</p>
        {live?<div className="downloads"><a className="inline" href={b.pdf} download>Download PDF</a>
          {b.audio&&<a className="inline" href={b.audio} download>Download MP3</a>}</div>:
          <span className="note">Preview only · Downloads excluded</span>}</div>
      </section>;
    })}
    {owned.includes('soundtrack-bundle')&&<Link className="inline" to="study">Open the soundtrack in the cabin</Link>}
    <div className="restore">
      <h2>Restore purchases</h2>
      {live?<form onSubmit={restore}>
        <label htmlFor="email">Use the email you paid with.</label>
        <input id="email" required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
        <button className="outline" disabled={status==='sending'}>{status==='sending'?'Sending…':'Email an access link'}</button>
        <p role="status">{status==='sent'?'If this email has a purchase, an access link is on its way.':status==='error'?'Couldn’t request the link. Please try again.':''}</p>
      </form>:<p>Email recovery is off in this preview. Customers can request an access link using their checkout email.</p>}
    </div><Link to="home" className="gold">Browse stories</Link>
  </main>;
}
function Review({data,close,complete}){
  const dialog=useRef();
  useEffect(()=>{
    const el=dialog.current;el.showModal();return ()=>el.close();
  },[]);
  const book=books[data.id];
  return <dialog ref={dialog} aria-labelledby="review-title" onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="paper">
      <button className="dismiss" aria-label="Close order" onClick={close}><Icon name="close"/></button>
      <div className="kicker">{data.preview?'Private checkout preview':'Checkout'}</div>
      <h2 id="review-title">{book.title}</h2>
      <p>{book.contents}</p><div className="total"><span>One-time total</span><b>{money(data.cents)} USD</b></div>
      {data.preview?<><p className="muted">No payment will be taken. This preview won’t send email or unlock real downloads.</p>
        <button className="gold" onClick={complete}>Preview library access</button></>:data.error?
        <p role="alert">Checkout couldn’t open. No payment was taken. Close this window and try again.</p>:<p role="status">Opening secure checkout…</p>}
      <button className="inline" onClick={close}>Back to the book</button>
    </div>
  </dialog>;
}

export default function Store({live=false,standalone=false}){
  const [page,setPage]=useState(()=>resolvePage(location.href,standalone));
  const [metric]=useState(()=>live?startAnalytics():silent);
  const [owned,setOwned]=useState([]), [access,setAccess]=useState(live?'checking':'ready');
  const [notice,setNotice]=useState(''), [review,setReview]=useState(null);
  const [playing,setPlaying]=useState(false), sound=useRef(), pending=useRef(0);
  function go(next){
    if(next==='study' && live){location.assign(paths.study);return}
    if(next===page){window.scrollTo(0,0);return}
    const url=standalone?'#'+next:paths[next];
    try{history.pushState(null,'',url)}catch{if(standalone)location.hash=next}
    setPage(next);
  }
  function close(){pending.current++;setReview(null)}
  useLayoutEffect(()=>{
    document.title=(books[page]?.title||names[page])+' · Fogbound V';
    if('scrollRestoration'in history)history.scrollRestoration='manual';
    window.scrollTo(0,0);
    if(page==='home')metric('reading_home');
    if(page==='library')metric('library_open');
    const back=()=>{
      close();
      const target=resolvePage(location.href,standalone);
      if(live&&target==='study'){location.reload();return}
      setPage(target);
    };
    window.addEventListener('popstate',back);window.addEventListener('hashchange',back);
    return ()=>{window.removeEventListener('popstate',back);window.removeEventListener('hashchange',back)};
  },[page]);
  useEffect(()=>{
    if(!live)return;
    metric('site_visit');
    const q=new URLSearchParams(location.search);
    const paid=q.get('checkout')==='complete'||q.get('checkout')==='success';
    const id=q.get('artifact'), sessionId=q.get('session_id');
    if(q.get('archive')==='unrecognized')setNotice('That link expired. Request a fresh one below.');
    if(q.get('checkout')==='cancelled'||q.get('checkout')==='canceled')setNotice('Checkout was cancelled.');
    if(q.has('archive')||q.has('checkout'))history.replaceState(null,'',paths.library);
    request('archive-session',paid&&sessionId?{sessionId}:undefined).then(data=>{
      const items=data.entitlements||[];
      setOwned(items); setAccess('ready');
      if(paid){
        if(sessionId&&items.includes(id)){
          metric('checkout_complete',id);
          setNotice('Your book is ready. You can also find the download link in your email.');
        }else setNotice('We couldn’t confirm this order. Check your receipt before buying again.');
      }
    }).catch(()=>setAccess('error'));
  },[]);
  const mute=()=>sound.current?.pause();
  const toggleSound=()=>{
    if(playing){mute();return}
    document.querySelectorAll('.audio-sample audio').forEach(el=>el.pause());
    sound.current.volume=.38;
    sound.current.play().catch(()=>setPlaying(false));
  };
  async function order(id,amount,source){
    mute();document.querySelectorAll('audio').forEach(el=>el.pause());
    const book=books[id],cents=id==='fog'?contribution(amount):499;
    const state={id,cents,preview:!live};
    setReview(state);
    if(!live)return;
    const token=++pending.current;
    try{
      if(!import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)throw Error('Checkout unavailable');
      const clientSecret=await startCheckout(book.id,amount,source);
      if(token!==pending.current)return;
      metric('checkout_open',book.id);
      metric(id+'_order',book.id);if(source)metric(source+'_order',book.id);
      if(id==='fog')metric('what_lies_audio_acquire_start',book.id);
      setReview({...state,clientSecret});
    }catch{
      if(token===pending.current){metric('order_error',book.id);setReview({...state,error:true})}
    }
  }
  function demo(){
    if(live||!review?.preview)return;
    setOwned(list=>Array.from(new Set([...list,books[review.id].id])));
    setNotice('Sample order only. No payment or email was sent.');
    close();go('library');
  }
  const reading=page==='ben'||page==='nested';
  return <Site.Provider value={{go,page,metric,order,live,standalone,owned,access,notice,toggleSound,playing,mute}}>
    <audio src={ambience} ref={sound} loop preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
    {!reading&&<Header key={page}/>}
    {page==='home'?<Home/>:reading?<Reader key={page} id={page}/>:page==='study'?<StudyPreview/>:
      page==='library'?<Library/>:<><main><Offer key={page} id={page}/></main><Footer/></>}
    {review&&(live&&review.clientSecret?
      <Suspense fallback={<Review data={review} close={close}/>}>
        <Checkout itemName={books[review.id].title} clientSecret={review.clientSecret} onClose={close}/>
      </Suspense>:<Review data={review} close={close} complete={demo}/>)}
  </Site.Provider>;
}

// Used only in the offline export for viewers that show HTML with scripting disabled.
export function StaticHome(){
  return <Site.Provider value={{page:'home',owned:[],standalone:true}}>
    <Header/><Home/>
  </Site.Provider>;
}
