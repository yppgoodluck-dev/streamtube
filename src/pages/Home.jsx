import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { videos,categories } from '../data/videos'
import VideoCard from '../components/VideoCard'
import { getVideos } from '../lib/api'
import { supabaseReady } from '../lib/supabase'
export default function Home(){
 const [active,setActive]=useState('All'),[feed,setFeed]=useState(videos),[loading,setLoading]=useState(supabaseReady),[loadError,setLoadError]=useState('')
 const [params]=useSearchParams(),q=params.get('q')||''
 useEffect(()=>{let live=true;getVideos().then(remote=>{if(live&&remote)setFeed([...remote,...videos.filter(local=>!remote.some(item=>item.id===local.id))])}).catch(e=>{if(live)setLoadError(e.message||'Could not load videos')}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[])
 const list=useMemo(()=>feed.filter(v=>(active==='All'||active==='Recently uploaded'||v.category===active)&&(!q||`${v.title} ${v.channel} ${v.category}`.toLowerCase().includes(q.toLowerCase()))),[active,q,feed])
 return <><div className="categories">{categories.map(c=><button onClick={()=>setActive(c)} key={c} className={`category ${active===c?'category-active':''}`}>{c}</button>)}</div><div className="page-heading"><div><div className="eyebrow"><Sparkles size={13}/> CURATED FOR YOU</div><h1>{q?`Results for “${q}”`:active==='All'?'Good afternoon, Jordan.':'Explore '+active}</h1><p>{loading?'Loading videos…':loadError?'Showing sample videos · '+loadError:q?`${list.length} videos found`:active==='All'?'A little inspiration for wherever your day takes you.':`The latest from the ${active.toLowerCase()} community.`}</p></div><button className="explore-link" onClick={()=>setActive('Recently uploaded')}>Explore all <ArrowRight size={16}/></button></div><section className="video-grid">{list.map((video,i)=><div key={video.id} className="card-animate" style={{animationDelay:`${Math.min(i,8)*45}ms`}}><VideoCard video={video}/></div>)}</section>{list.length===0&&!loading&&<div className="empty-state"><span>◌</span><h2>No videos found</h2><p>Try another search or browse a category.</p></div>}</>
}

