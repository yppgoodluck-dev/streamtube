import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Sparkles, UploadCloud } from 'lucide-react'
import { categories } from '../data/videos'
import VideoCard from '../components/VideoCard'
import { getVideos } from '../lib/api'

export default function Home(){
 const [active,setActive]=useState('All'),[feed,setFeed]=useState([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState('')
 const [params]=useSearchParams(),q=params.get('q')||''
 useEffect(()=>{let live=true;getVideos().then(videos=>{if(live)setFeed(videos)}).catch(error=>{if(live)setLoadError(error.message||'Could not load videos.')}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[])
 const list=useMemo(()=>feed.filter(video=>(active==='All'||active==='Recently uploaded'||video.category===active)&&(!q||`${video.title} ${video.channel} ${video.category}`.toLowerCase().includes(q.toLowerCase()))),[active,q,feed])
 const emptyTitle=q?'No matching videos':active==='All'?'No videos yet':`No ${active.toLowerCase()} videos yet`
 return <><div className="categories">{categories.map(category=><button onClick={()=>setActive(category)} key={category} className={`category ${active===category?'category-active':''}`}>{category}</button>)}</div><div className="page-heading"><div><div className="eyebrow"><Sparkles size={13}/> STREAMTUBE VIDEOS</div><h1>{q?`Search results for “${q}”`:active==='All'?'Discover videos':'Explore '+active}</h1><p>{loading?'Loading uploaded videos…':loadError?loadError:q?`${list.length} videos found`:`${list.length} videos available`}</p></div><button className="explore-link" onClick={()=>setActive('Recently uploaded')}>Explore all <ArrowRight size={16}/></button></div>{list.length>0?<section className="video-grid">{list.map((video,index)=><div key={video.id} className="card-animate" style={{animationDelay:`${Math.min(index,8)*45}ms`}}><VideoCard video={video}/></div>)}</section>:!loading&&<div className="empty-state"><span><UploadCloud size={28}/></span><h2>{emptyTitle}</h2><p>{q?'Try a different search, or be the first to publish a video.':'Be the first to share a video in this feed.'}</p><Link className="upload-submit empty-upload-link" to="/upload"><UploadCloud size={16}/> Upload a video</Link></div>}</>
}
