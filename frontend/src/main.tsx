import React from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LayoutDashboard, AlertTriangle, Map, Wrench, Users, ChartNoAxesCombined, Settings, Search, Bell } from 'lucide-react';
import { io } from 'socket.io-client';
import './styles.css';

const API = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:3000');
type Incident={id:string,title:string,category:string,status:string,priority:string,latitude:number,longitude:number,description:string};
const nav=[['Overview',LayoutDashboard],['Incidents',AlertTriangle],['Map',Map],['Interventions',Wrench],['Teams',Users],['Analytics',ChartNoAxesCombined],['Administration',Settings]];

function App(){
  const [section,setSection]=React.useState('Overview');
  const [incidents,setIncidents]=React.useState<Incident[]>([]);
  const [stats,setStats]=React.useState<any>({});
  const [trends,setTrends]=React.useState<any[]>([]);
  const [categories,setCategories]=React.useState<any[]>([]);
  const [loadError,setLoadError]=React.useState('');
  const [selectedIncident,setSelectedIncident]=React.useState<Incident|null>(null);
  const load=React.useCallback(()=>{Promise.all([
    fetch(`${API}/api/incidents`).then(r=>{if(!r.ok) throw new Error(`Incidents request failed (${r.status})`);return r.json()}),
    fetch(`${API}/api/dashboard/statistics`).then(r=>{if(!r.ok) throw new Error(`Statistics request failed (${r.status})`);return r.json()}),
    fetch(`${API}/api/dashboard/trends`).then(r=>{if(!r.ok) throw new Error(`Trends request failed (${r.status})`);return r.json()}),
    fetch(`${API}/api/dashboard/categories`).then(r=>{if(!r.ok) throw new Error(`Categories request failed (${r.status})`);return r.json()})
  ]).then(([i,s,t,c])=>{setIncidents(i.data||[]);setStats(s);setTrends(t);setCategories(c);setLoadError('')}).catch(error=>setLoadError(error instanceof Error?error.message:'Unable to load CITY data'));},[]);
  React.useEffect(()=>{
    load();
    const socket=io(API,{transports:['websocket','polling']});
    socket.on('incident.created',load);
    socket.on('incident.updated',load);
    socket.on('incident.archived',load);
    const interval=window.setInterval(load,15000);
    return ()=>{socket.disconnect();window.clearInterval(interval)};
  },[load]);
  const mutate=async (method:string,path:string,body?:any)=>{
    const response=await fetch(`${API}${path}`,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    if(!response.ok){setLoadError(`Request failed (${response.status})`);return false}
    await load();return true;
  };
  const createIncident=()=>{
    const title=window.prompt('Incident title');
    if(!title)return;
    const description=window.prompt('Incident description','Reported through the management dashboard')||'Reported through the management dashboard';
    mutate('POST','/api/incidents',{title,description,category:'Roads',latitude:36.7538,longitude:3.0588,priority:'Medium'});
  };
  const updateIncident=(incident:Incident)=>{
    const status=window.prompt('Status (Pending, Under Review, In Progress, Resolved, Archived)',incident.status);
    if(status)mutate('PATCH',`/api/incidents/${incident.id}`,{status});
  };
  const archiveIncident=(incident:Incident)=>{if(window.confirm(`Archive ${incident.id}?`))mutate('DELETE',`/api/incidents/${incident.id}`)};
  return <div className="app">
    <aside><div className="brand"><b>CITY</b><span>Operations</span></div><nav>{nav.map(([name,Icon]:any)=><button key={name} className={section===name?'active':''} onClick={()=>setSection(name)}><Icon size={18}/>{name}</button>)}</nav><div className="operator"><div className="avatar">CA</div><div><b>City Admin</b><small>Administrator</small></div></div></aside>
    <main><header><div><small>Municipal operations</small><h1>{section}</h1></div><div className="actions"><label><Search size={16}/><input placeholder="Search"/></label><button className="icon"><Bell size={18}/></button></div></header>
      {loadError&&<div className="error-banner" role="alert">{loadError}</div>}
      {section==='Overview'&&<Overview stats={stats} trends={trends} categories={categories} incidents={incidents}/>}
      {section==='Incidents'&&<><Incidents incidents={incidents} onCreate={createIncident} onUpdate={updateIncident} onArchive={archiveIncident} onSelect={setSelectedIncident}/>{selectedIncident&&<section className="panel incident-detail"><button className="detail-close" onClick={()=>setSelectedIncident(null)}>Close</button><h2>{selectedIncident.title}</h2><p>{selectedIncident.description}</p><div className="detail-grid"><b>ID</b><span>{selectedIncident.id}</span><b>Category</b><span>{selectedIncident.category}</span><b>Status</b><span>{selectedIncident.status}</span><b>Priority</b><span>{selectedIncident.priority}</span><b>Coordinates</b><span>{selectedIncident.latitude}, {selectedIncident.longitude}</span></div></section>}</>}
      {section==='Map'&&<MapView incidents={incidents}/>}
      {section==='Interventions'&&<Interventions token="" incidents={incidents}/>}
      {section==='Teams'&&<Teams token="" />}
      {section==='Analytics'&&<Analytics trends={trends} categories={categories}/>}
      {section==='Administration'&&<Administration token="" />}
    </main>
  </div>
}

function Stat({label,value,tone}:{label:string,value:number|string,tone:string}){return <div className="stat"><span className={tone}/><small>{label}</small><b>{value}</b></div>}
function Overview({stats,trends,categories,incidents}:any){const palette=['#68714a','#3f3228','#a08b58','#d7cfb9','#75624f'];return <><section className="stats"><Stat label="Total reported" value={stats.total||0} tone="teal"/><Stat label="Pending" value={stats.pending||0} tone="amber"/><Stat label="In progress" value={stats.inProgress||0} tone="blue"/><Stat label="Resolved" value={stats.resolved||0} tone="green"/><Stat label="High priority" value={stats.highPriority||0} tone="red"/><Stat label="Avg. resolution" value={`${stats.averageResolutionHours||0}h`} tone="purple"/></section>
<section className="grid"><div className="panel chart"><h3>Incident trend</h3><ResponsiveContainer width="100%" height={220}><BarChart data={trends}><XAxis dataKey="period"/><YAxis/><Tooltip/><Bar dataKey="count" fill="#68714a" radius={[0,0,0,0]}/></BarChart></ResponsiveContainer></div><div className="panel chart"><h3>By category</h3><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={categories} dataKey="count" nameKey="name" innerRadius={55} outerRadius={85}>{categories.map((_:any,i:number)=><Cell key={i} fill={palette[i%palette.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div></section>
<section className="panel"><h3>Recent reports</h3><Incidents incidents={incidents.slice(0,5)} compact/></section></>}

function Incidents({incidents,compact=false,onCreate,onUpdate,onArchive,onSelect}:{incidents:Incident[],compact?:boolean,onCreate?:()=>void,onUpdate?: (incident:Incident)=>void,onArchive?: (incident:Incident)=>void,onSelect?: (incident:Incident)=>void}){return <div className={compact?'table compact':'table'}>{!compact&&<div className="toolbar"><button className="primary" onClick={onCreate}>New report</button><select><option>All categories</option></select><select><option>All statuses</option></select></div>}<table><thead><tr><th>ID</th><th>Incident</th><th>Category</th><th>Status</th><th>Priority</th>{!compact&&<th>Actions</th>}</tr></thead><tbody>{incidents.map((x,i)=><tr key={x.id||i}><td>{x.id}</td><td><button className="incident-title" onClick={()=>onSelect?.(x)}><b>{x.title}</b><small>{x.description}</small></button></td><td>{x.category}</td><td><span className={'pill '+String(x.status).toLowerCase().replace(' ','')}>{x.status}</span></td><td>{x.priority}</td>{!compact&&<td className="row-actions"><button onClick={()=>onUpdate?.(x)}>Update</button><button onClick={()=>onArchive?.(x)}>Archive</button></td>}</tr>)}</tbody></table></div>}

function MapView({incidents}:{incidents:Incident[]}){return <section className="panel map-panel"><MapContainer center={[36.7538,3.0588]} zoom={12} style={{height:'calc(100vh - 210px)',width:'100%'}}><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{incidents.filter(x=>x.latitude&&x.longitude).map(x=><Marker key={x.id} position={[x.latitude,x.longitude]}><Popup><b>{x.title}</b><br/>{x.category} · {x.priority}</Popup></Marker>)}</MapContainer></section>}

function Analytics({trends,categories}:any){return <section className="grid"><div className="panel chart"><h3>Monthly incident trend</h3><ResponsiveContainer width="100%" height={300}><BarChart data={trends}><XAxis dataKey="period"/><YAxis/><Tooltip/><Bar dataKey="count" fill="#68714a"/></BarChart></ResponsiveContainer></div><div className="panel"><h3>Frequency</h3>{categories.map((x:any)=><div className="freq" key={x.name}><span>{x.name}</span><b>{x.count}</b></div>)}</div></section>}

function Interventions({token,incidents}:{token:string,incidents:Incident[]}){
  const [rows,setRows]=React.useState<any[]>([]);
  const [teams,setTeams]=React.useState<any[]>([]);
  const [error,setError]=React.useState('');
  const load=React.useCallback(()=>{Promise.all([fetch(`${API}/api/interventions`),fetch(`${API}/api/teams`)]).then(async([a,b])=>{setRows(await a.json());setTeams(await b.json())}).catch(()=>setError('Unable to load interventions'));},[]);
  React.useEffect(()=>{load()},[load]);
  const create=async()=>{
    if(!incidents.length||!teams.length){setError('An incident and team are required');return}
    const incidentId=window.prompt('Incident ID',incidents[0].id);const teamId=window.prompt('Team ID',teams[0].id);if(!incidentId||!teamId)return;
    const headers:any={'Content-Type':'application/json'};if(token)headers.Authorization=`Bearer ${token}`;
    const response=await fetch(`${API}/api/interventions`,{method:'POST',headers,body:JSON.stringify({incidentId,teamId,priority:'Medium',status:'Pending',deadline:'2026-12-31T18:00:00Z'})});
    if(!response.ok)setError(`Create failed (${response.status})`);else load();
  };
  const updateStatus=async(row:any)=>{
    const status=window.prompt('Status (Pending, Assigned, In Progress, Completed, Cancelled)',row.status);
    if(!status)return;
    const headers:any={'Content-Type':'application/json'};if(token)headers.Authorization=`Bearer ${token}`;
    const response=await fetch(`${API}/api/interventions/${row.id}`,{method:'PATCH',headers,body:JSON.stringify({status})});
    if(!response.ok)setError(`Update failed (${response.status})`);else load();
  };
  return <section className="panel"><div className="toolbar"><h3>Interventions</h3><button className="primary" onClick={create}>Create intervention</button></div>{error&&<div className="error-banner">{error}</div>}<table className="wide-table"><thead><tr><th>ID</th><th>Incident</th><th>Team</th><th>Status</th><th>Priority</th><th>Deadline</th><th>Action</th></tr></thead><tbody>{rows.map((row:any)=><tr key={row.id}><td>{row.id}</td><td>{row.incidentId}</td><td>{row.teamId||'Unassigned'}</td><td>{row.status}</td><td>{row.priority}</td><td>{row.deadline?new Date(row.deadline).toLocaleDateString():'-'}</td><td><button onClick={()=>updateStatus(row)}>Update</button></td></tr>)}</tbody></table></section>
}

function Teams({token}:{token:string}){
  const [rows,setRows]=React.useState<any[]>([]);
  const [error,setError]=React.useState('');
  const load=React.useCallback(()=>fetch(`${API}/api/teams`).then(r=>r.json()).then(setRows).catch(()=>setError('Unable to load teams')),[]);
  React.useEffect(()=>{load()},[load]);
  const create=async()=>{
    const name=window.prompt('Team name');if(!name)return;
    const specialization=window.prompt('Specialization','General')||'General';
    const headers:any={'Content-Type':'application/json'};if(token)headers.Authorization=`Bearer ${token}`;
    const response=await fetch(`${API}/api/teams`,{method:'POST',headers,body:JSON.stringify({name,specialization})});
    if(!response.ok)setError(`Create failed (${response.status})`);else load();
  };
  const addMember=async(team:any)=>{
    const userId=window.prompt(`User ID to add to ${team.name}`);if(!userId)return;
    const headers:any={'Content-Type':'application/json'};if(token)headers.Authorization=`Bearer ${token}`;
    const response=await fetch(`${API}/api/teams/${team.id}/members`,{method:'POST',headers,body:JSON.stringify({userId})});
    if(!response.ok)setError(`Add member failed (${response.status})`);else load();
  };
  return <section className="panel"><div className="toolbar"><h3>Technical teams</h3><button className="primary" onClick={create}>Create team</button></div>{error&&<div className="error-banner">{error}</div>}<div className="team-grid">{rows.map((team:any)=><article className="team-card" key={team.id}><h3>{team.name}</h3><p>{team.specialization}</p><small>{team.members?.length||0} members · {team.interventions?.length||0} interventions</small><button onClick={()=>addMember(team)}>Add member</button></article>)}</div></section>
}

function Administration({token}:{token:string}){
  const [rows,setRows]=React.useState<any[]>([]);
  const [error,setError]=React.useState('');
  React.useEffect(()=>{const headers:any={};if(token)headers.Authorization=`Bearer ${token}`;fetch(`${API}/api/admin/users`,{headers}).then(r=>r.ok?r.json():[]).then(setRows).catch(()=>setError('Unable to load administration data'))},[token]);
  return <section className="grid"><div className="panel"><h3>Users and roles</h3>{error&&<div className="error-banner">{error}</div>}<table className="wide-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{rows.map((row:any)=><tr key={row.id}><td>{row.name}</td><td>{row.email}</td><td>{row.role?.name||row.role}</td></tr>)}</tbody></table></div><div className="panel"><h3>Platform</h3><p>API and Swagger are available for mobile integration.</p><a href={`${API}/docs`} target="_blank">Open API documentation</a></div></section>
}

createRoot(document.getElementById('root')!).render(<App/>);
