"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const MESES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
function formatoHora12(hora24: string) {
  const [h, m] = hora24.split(":").map(Number);
  const ampm = h < 12 ? "AM" : "PM";
  return `${h%12||12}:${String(m).padStart(2,"0")} ${ampm}`;
}
function formatoFechaCorta(fechaISO: string) {
  const [y, mo, d] = fechaISO.split("-").map(Number);
  return `${String(d).padStart(2,"0")}-${MESES[mo-1]}`;
}
function esHoraComida(barbero: string, hora: string) {
  const [h, m] = hora.split(":").map(Number);
  const minutos = h*60+m;
  if (barbero.toLowerCase().includes("jorge")) return minutos >= 900 && minutos < 1000;
  return minutos >= 900 && minutos < 960;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string
);

// --- ARREGLOS JORGE ---
const MESES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const DIAS_SEM = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
function formatoHora12(hora24: string) {
  if (!hora24) return "";
  const [h, m] = hora24.split(":").map(Number);
  const ampm = h < 12 ? "AM" : "PM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2,"0")} ${ampm}`;
}
function formatoFechaCorta(fechaISO: string) {
  const [y, mo, d] = fechaISO.split("-").map(Number);
  return `${String(d).padStart(2,"0")}-${MESES[mo-1]}`;
}
function esHoraComida(barbero: string, hora: string) {
  const [h, m] = hora.split(":").map(Number);
  const minutos = h*60 + m;
  const nombre = (barbero || "").toLowerCase();
  if (nombre.includes("jorge")) {
    return minutos >= 15*60 && minutos < 16*60+40;
  }
  return minutos >= 15*60 && minutos < 16*60;
}
function proximosDias(n: number) {
  const arr: any[] = [];
  for (let i=0;i<n;i++) {
    const f = new Date(); f.setDate(f.getDate()+i);
    const iso = f.getFullYear()+"-"+String(f.getMonth()+1).padStart(2,"0")+"-"+String(f.getDate()).padStart(2,"0");
    arr.push({ iso, etiqueta: formatoFechaCorta(iso), diaSem: DIAS_SEM[f.getDay()] });
  }
  return arr;
}
function generarHoras() {
  const horas: string[] = [];
  for (let h=10; h<=21; h++) {
    for (let m=0; m<60; m+=40) {
      if (h===21 && m>0) continue;
      horas.push(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`);
    }
  }
  return horas;
}

export default function Page() {
  const [servicios, setServicios] = useState<any[]>([]);
  const [barberos, setBarberos] = useState<any[]>([]);
  const [citas, setCitas] = useState<any[]>([]);
  const [horarios, setHorarios] = useState<any[]>([]);
  const [barbero, setBarbero] = useState("Jorge");
  const [servicioId, setServicioId] = useState<number | null>(null);
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0,10));
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [msg, setMsg] = useState("");
  const [vista, setVista] = useState<"cliente"|"admin">("cliente");
  const [pin, setPin] = useState("");
  const [barberoLogueado, setBarberoLogueado] = useState<any>(null);
  const [nuevoServicio, setNuevoServicio] = useState({ nombre:"", precio_adulto:"", precio_nino:"", duracion_min:"40" });
  const [horaBloquear, setHoraBloquear] = useState("");

  const cargar = async () => {
    const s = await supabase.from("servicios").select("*").eq("activo", true).order("id");
    if (s.data) { setServicios(s.data); if (s.data.length>0 && !servicioId) setServicioId(s.data[0].id); }
    const b = await supabase.from("barberos").select("*").order("id");
    if (b.data && b.data.length>0) setBarberos(b.data);
    else setBarberos([{nombre:"Jorge",pin:"1234"},{nombre:"Issac",pin:"2222"},{nombre:"Solís",pin:"3333"}]);
    const c = await supabase.from("citas").select("*").order("id", {ascending:false});
    if (c.data) setCitas(c.data);
    const h = await supabase.from("horarios").select("*").order("id");
    if (h.data) setHorarios(h.data);
  };
  useEffect(()=>{ cargar(); },[]);

  const dias = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
  const diaNombre = dias[new Date(fecha+"T12:00:00").getDay()];
  const horasOcupadas = citas.filter((x:any)=>x.barbero===barbero && x.fecha===fecha && x.estado!=="cancelada").map((x:any)=>x.hora);
  const todasHoras = generarHoras();
  const horasDisponibles = todasHoras.filter((h)=> !horasOcupadas.includes(h) && !esHoraComida(barbero, h));

  const agendar = async () => {
    if (!servicioId || !nombre || !telefono || !hora) { setMsg("Llena nombre, teléfono, servicio, fecha y hora"); return; }
    const servicio = servicios.find((x:any)=>x.id===servicioId);
    const { error } = await supabase.from("citas").insert([{ barbero, servicio: servicio?.nombre, cliente_nombre: nombre, telefono, fecha, hora, estado: "pendiente" }]);
    if (error) setMsg("Error: "+error.message);
    else { setMsg(`✅ Cita agendada con ${barbero}, ${servicio?.nombre} el ${formatoFechaCorta(fecha)} a las ${formatoHora12(hora)}`); setNombre(""); setTelefono(""); setHora(""); cargar(); }
  };

  const login = () => {
    const encontrado = barberos.find((b:any)=>b.pin===pin);
    if (encontrado) { setBarberoLogueado(encontrado); setPin(""); setMsg(""); }
    else setMsg("PIN incorrecto");
  };
  const cambiarEstado = async (id:number, estado:string) => {
    await supabase.from("citas").update({ estado }).eq("id", id); cargar();
  };
  const agregarServicio = async () => {
    if (!nuevoServicio.nombre || !nuevoServicio.precio_adulto) { setMsg("Pon nombre y precio adulto"); return; }
    await supabase.from("servicios").insert([{ nombre: nuevoServicio.nombre, precio_adulto: Number(nuevoServicio.precio_adulto), precio_nino: Number(nuevoServicio.precio_nino||0), duracion_min: Number(nuevoServicio.duracion_min||40), barbero, activo: true }]);
    setNuevoServicio({ nombre:"", precio_adulto:"", precio_nino:"", duracion_min:"40" }); cargar();
  };
  const eliminarServicio = async (id:number) => {
    await supabase.from("servicios").update({ activo: false }).eq("id", id); cargar();
  };
  const bloquearHora = async () => {
    if (!horaBloquear) return;
    await supabase.from("citas").insert([{ barbero, servicio: "BLOQUEO", cliente_nombre: "Bloqueado", telefono: "", fecha, hora: horaBloquear, estado: "bloqueada" }]);
    setHoraBloquear(""); cargar();
  };

  const citasBarbero = barberoLogueado ? citas.filter((c:any)=>c.barbero===barberoLogueado.nombre) : [];

  return (
    <div style={{maxWidth:520,margin:"0 auto",padding:16,fontFamily:"sans-serif",background:"#0b0b0b",color:"white",minHeight:"100vh"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <h1 style={{fontSize:26,fontWeight:900}}>BARBERÍA ROMA</h1>
        <button onClick={()=>setVista(vista==="cliente"?"admin":"cliente")} style={{padding:"8px 12px",borderRadius:10,background:"#d4af37",color:"black",fontWeight:800,border:"none"}}>{vista==="cliente"?"Soy Barbero":"Soy Cliente"}</button>
      </div>
      <p style={{opacity:0.7,marginTop:-8}}>Agenda tu corte con estilo</p>

      {vista==="cliente" && (
        <>
          <h2 style={{marginTop:16}}>1. Elige barbero</h2>
          <div style={{display:"flex",gap:8}}>
            {barberos.map((b:any)=>(
              <button key={b.nombre} onClick={()=>{setBarbero(b.nombre); setHora("");}} style={{flex:1,padding:12,borderRadius:12,border: barbero===b.nombre?"2px solid #d4af37":"1px solid #333",background: barbero===b.nombre?"#d4af37":"#1a1a1a",color: barbero===b.nombre?"black":"white",fontWeight:800}}>{b.nombre}</button>
            ))}
          </div>

          <h2 style={{marginTop:20}}>2. Elige servicio</h2>
          {servicios.length===0 ? <p>Aún no hay servicios</p> : servicios.map((s:any)=>(
            <button key={s.id} onClick={()=>setServicioId(s.id)} style={{display:"block",width:"100%",textAlign:"left",padding:12,marginBottom:8,borderRadius:12,border: servicioId===s.id?"2px solid #d4af37":"1px solid #333",background:"#1a1a1a",color:"white"}}>
              <b>{s.nombre}</b> — Adulto ${s.precio_adulto} / Niño ${s.precio_nino} — {s.duracion_min} min
            </button>
          ))}

          <h2 style={{marginTop:20}}>3. Elige día</h2>
          <p style={{opacity:0.7,fontSize:13}}>Puedes agendar hasta 30 días, incluyendo 24-Dic y 31-Dic</p>
          <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:8}}>
            {proximosDias(30).map((d:any)=>(
              <button key={d.iso} onClick={()=>{setFecha(d.iso); setHora("");}} style={{minWidth:72,padding:"10px 6px",borderRadius:12,border: fecha===d.iso?"2px solid #d4af37":"1px solid #333",background: fecha===d.iso?"#d4af37":"#1a1a1a",color: fecha===d.iso?"black":"white",fontWeight:800}}>
                <div style={{fontSize:11,opacity:0.8}}>{d.diaSem}</div>
                <div>{d.etiqueta}</div>
              </button>
            ))}
          </div>

          <h2 style={{marginTop:12}}>4. Elige hora — {diaNombre} {formatoFechaCorta(fecha)}</h2>
          <p style={{opacity:0.7,fontSize:13}}>{barbero} come de {barbero.toLowerCase().includes("jorge")?"3:00 PM a 4:40 PM":"3:00 PM a 4:00 PM"}, esas horas no aparecen.</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
            {horasDisponibles.map((h:string)=>(
              <button key={h} onClick={()=>setHora(h)} style={{padding:"10px 12px",borderRadius:10,border: hora===h?"2px solid #d4af37":"1px solid #333",background: hora===h?"#d4af37":"#1a1a1a",color: hora===h?"black":"white",fontWeight:800}}>{formatoHora12(h)}</button>
            ))}
          </div>
          {horasDisponibles.length===0 && <p>No hay horas libres ese día</p>}

          <h2 style={{marginTop:20}}>5. Tus datos</h2>
          <input value={nombre} onChange={(e)=>setNombre(e.target.value)} placeholder="Tu nombre" style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,border:"1px solid #333",background:"#1a1a1a",color:"white"}} />
          <input value={telefono} onChange={(e)=>setTelefono(e.target.value)} placeholder="Tu WhatsApp" style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,border:"1px solid #333",background:"#1a1a1a",color:"white"}} />
          <button onClick={agendar} style={{width:"100%",padding:14,borderRadius:12,background:"#d4af37",color:"black",fontWeight:900,border:"none"}}>Agendar cita</button>
          {msg && <p style={{marginTop:12}}>{msg}</p>}
        </>
      )}

      {vista==="admin" && !barberoLogueado && (
        <>
          <h2 style={{marginTop:20}}>Entrar como barbero</h2>
          <p style={{opacity:0.7}}>Jorge 1234 • Issac 2222 • Solís 3333</p>
          <input value={pin} onChange={(e)=>setPin(e.target.value)} placeholder="PIN" inputMode="numeric" style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,border:"1px solid #333",background:"#1a1a1a",color:"white"}} />
          <button onClick={login} style={{width:"100%",padding:14,borderRadius:12,background:"#d4af37",color:"black",fontWeight:900,border:"none"}}>Entrar</button>
          {msg && <p>{msg}</p>}
        </>
      )}

      {vista==="admin" && barberoLogueado && (
        <>
          <h2 style={{marginTop:20}}>Hola, {barberoLogueado.nombre} 👋</h2>
          <button onClick={()=>setBarberoLogueado(null)} style={{padding:"8px 12px",borderRadius:10,background:"#333",color:"white",border:"none"}}>Salir</button>
          <h3 style={{marginTop:16}}>Mis citas</h3>
          {citasBarbero.length===0 ? <p>No tienes citas</p> : citasBarbero.map((c:any)=>(
            <div key={c.id} style={{padding:12,marginBottom:8,borderRadius:12,background:"#1a1a1a",border:"1px solid #333"}}>
              <b>{c.cliente_nombre}</b> — {c.servicio} — {formatoFechaCorta(c.fecha)} a las {formatoHora12(c.hora)} — {c.telefono} — <b>{c.estado}</b>
              <div style={{display:"flex",gap:6,marginTop:8}}>
                <button onClick={()=>cambiarEstado(c.id,"aceptada")} style={{padding:"6px 10px",borderRadius:8,background:"#22c55e",color:"white",border:"none"}}>Aceptar</button>
                <button onClick={()=>cambiarEstado(c.id,"completada")} style={{padding:"6px 10px",borderRadius:8,background:"#d4af37",color:"black",border:"none"}}>Completada</button>
                <button onClick={()=>cambiarEstado(c.id,"cancelada")} style={{padding:"6px 10px",borderRadius:8,background:"#ef4444",color:"white",border:"none"}}>Cancelar</button>
              </div>
            </div>
          ))}
          <h3 style={{marginTop:20}}>Bloquear una hora</h3>
          <p style={{opacity:0.7,fontSize:13}}>Para bloquear tu hora de comida u otra hora, elige día y hora.</p>
          <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:8}}>
            {proximosDias(30).map((d:any)=>(
              <button key={d.iso} onClick={()=>setFecha(d.iso)} style={{minWidth:70,padding:"8px 6px",borderRadius:10,border: fecha===d.iso?"2px solid #d4af37":"1px solid #333",background: fecha===d.iso?"#d4af37":"#1a1a1a",color: fecha===d.iso?"black":"white",fontWeight:800}}>{d.etiqueta}</button>
            ))}
          </div>
          <select value={horaBloquear} onChange={(e)=>setHoraBloquear(e.target.value)} style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,background:"#1a1a1a",color:"white",border:"1px solid #333"}}>
            <option value="">Elige hora a bloquear</option>
            {generarHoras().map((h:string)=>(<option key={h} value={h}>{formatoHora12(h)}</option>))}
          </select>
          <button onClick={bloquearHora} style={{width:"100%",padding:12,borderRadius:10,background:"#ef4444",color:"white",fontWeight:800,border:"none"}}>Bloquear hora</button>

          <h3 style={{marginTop:20}}>Mis servicios</h3>
          {servicios.map((s:any)=>(
            <div key={s.id} style={{display:"flex",justifyContent:"space-between",padding:10,background:"#1a1a1a",borderRadius:10,marginBottom:6}}>
              <span>{s.nombre} — ${s.precio_adulto}</span>
              <button onClick={()=>eliminarServicio(s.id)} style={{background:"transparent",color:"#ef4444",border:"none"}}>Eliminar</button>
            </div>
          ))}
          <input value={nuevoServicio.nombre} onChange={(e)=>setNuevoServicio({...nuevoServicio,nombre:e.target.value})} placeholder="Nombre del servicio" style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,background:"#1a1a1a",color:"white",border:"1px solid #333"}} />
          <input value={nuevoServicio.precio_adulto} onChange={(e)=>setNuevoServicio({...nuevoServicio,precio_adulto:e.target.value})} placeholder="Precio adulto" inputMode="numeric" style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,background:"#1a1a1a",color:"white",border:"1px solid #333"}} />
          <input value={nuevoServicio.precio_nino} onChange={(e)=>setNuevoServicio({...nuevoServicio,precio_nino:e.target.value})} placeholder="Precio niño" inputMode="numeric" style={{width:"100%",padding:12,marginBottom:8,borderRadius:10,background:"#1a1a1a",color:"white",border:"1px solid #333"}} />
          <button onClick={agregarServicio} style={{width:"100%",padding:12,borderRadius:10,background:"#d4af37",color:"black",fontWeight:900,border:"none"}}>+ Agregar servicio</button>
          {msg && <p>{msg}</p>}
        </>
      )}
    </div>
  );
}
