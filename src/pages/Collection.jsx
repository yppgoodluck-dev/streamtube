import { useEffect,useState } from 'react'
import { Link,useLocation } from 'react-router-dom'
import { Clock3,Radio,Clapperboard,ThumbsUp,Play,UploadCloud } from 'lucide-react'
import VideoCard from '../components/VideoCard'
import { useAuth } from '../context/AuthContext'
import { supabaseReady,supabase } from '../lib/supabase'
import { getCollectionIds,getSubscriptions,getVideos } from '../lib/api'

const pages={
 '/shorts':{title:'Shorts',sub:'Quick videos from StreamTube creators.',icon:Clapperboard},
 '/history':{title:'Your watch history',sub:'Pick up where you left off.',icon:Clock3},
 '/watch-later':{title:'Watch later',sub:'Videos you saved for another time.',icon:Clock3},
 '/liked':{title:'Liked videos',sub:'Videos you gave a thumbs up.',icon:ThumbsUp},
 '/subscriptions':{title:'Subscriptions',sub:'New videos from creators you follow.',icon:Radio},
}
const localIds=key=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}

export default function Collection(){
 const path=useLocation().pathname,{user}=useAuth(),config=pages[path]||pages['/subscriptions'],Icon=config.icon
 const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('')
 useEffect(()=>{let live=true;async function load(){setLoading(true);setError('');try{const catalog=await getVideos();let result=[];if(path==='/shorts')result=catalog;else if(path==='/history'){const ids=user&&supabaseReady?await getCollectionIds('watch_history',user.id):localIds('streamtube-history');result=ids.map(id=>catalog.find(video=>video.id===id)).filter(Boolean)}else if(path==='/watch-later'){const ids=user&&supabaseReady?await getCollectionIds('watch_later',user.id):localIds('streamtube-watch-later');result=ids.map(id=>catalog.find(video=>video.id===id)).filter(Boolean)}else if(path==='/liked'&&user&&supabaseReady){const {data, error:queryError}=await supabase.from('video_reactions').select('video_id').eq('user_id',user.id).eq('reaction','like');if(queryError)throw queryError;result=(data||[]).map(row=>catalog.find(video=>video.id===row.video_id)).filter(Boolean)}else if(path==='/subscriptions'&&user&&supabaseReady){const owners=await getSubscriptions(user.id);result=catalog.filter(video=>owners.includes(video.ownerId))}if(live)setItems(result)}catch(err){if(live){setItems([]);setError(err.message||'Could not load this list.')}}finally{if(live)setLoading(false)}}load();return()=>{live=false}},[path,user])
 return <div className="collection-page"><div className="collection-hero"><div className="collection-icon"><Icon size={24}/></div><div><div className="eyebrow">YOUR STREAMTUBE</div><h1>{config.title}</h1><p>{loading?'Loading uploaded videos…':config.sub}</p></div></div>{error&&<p className="backend-inline-error">{error}</p>}{path==='/shorts'&&items.length>0?<div className="shorts-grid">{items.map(video=><Link to={`/watch/${video.id}`} key={video.id} className="short-card">{video.image&&<img src={video.image} alt=""/>}<span><Play size={16} fill="white"/>{video.views}</span><b>{video.title}</b><small>{video.channel}</small></Link>)}</div>:items.length>0?<section className="video-grid">{items.map(video=><VideoCard key={video.id} video={video}/>)}</section>:!loading&&<div className="empty-state"><span><UploadCloud size={28}/></span><h2>{error?'Could not load videos':path==='/subscriptions'&&!user?'Sign in to see your subscriptions':'No videos here yet'}</h2><p>{path==='/history'?'Videos you watch will appear here.':path==='/watch-later'?'Save a video to keep it here for later.':path==='/subscriptions'&&!user?'Sign in to follow creators and see their uploads.':'Be the first to share a video on StreamTube.'}</p><Link className="upload-submit empty-upload-link" to="/upload"><UploadCloud size={16}/> Upload a video</Link></div>}</div>
}
