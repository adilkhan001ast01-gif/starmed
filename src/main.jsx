import React,{useEffect,useMemo,useState}from'react';
import{createRoot}from'react-dom/client';
import{ArrowRight,Baby,CalendarDays,Check,ChevronLeft,ChevronRight,CircleCheck,Clock3,Ear,MapPin,Menu,MessageCircle,Microscope,Phone,ScanFace,ShieldCheck,Sparkles,Stethoscope,X}from'lucide-react';
import { demo, request } from './crm/api/http';
import{isDateUnavailable,isSlotUnavailable,validateClient}from'./booking';import'./styles.css';import'./crm/crm.css';import{CrmApp}from'./crm/CrmApp';
const clinic={phone:'+7 (705) 229-07-04',tel:'tel:+77052290704',wa:'https://wa.me/77052290704',insta:'https://www.instagram.com/dr_kusainova/',address:'г. Сатпаев, ул. Абая, 63',map:'https://yandex.kz/maps/ru/org/starmed_clinic/180694605808/'};
const services=[['Консультация ЛОР-врача','Осмотр, сбор жалоб и понятный план диагностики и лечения.','30 мин','Приём',Stethoscope],['Детский приём','Бережный осмотр детей с учётом возраста и спокойным объяснением для родителей.','30 мин','Детям',Baby],['Эндоскопическая диагностика','Детальный осмотр ЛОР-органов для уточнения причины симптомов.','40 мин','Диагностика',Microscope],['Проверка слуха','Оценка слуха при снижении слышимости, шуме или заложенности уха.','30 мин','Ухо',Ear],['Промывание носа и пазух','Процедура по показаниям врача при воспалении и затруднённом дыхании.','20 мин','Нос',ScanFace],['Удаление серной пробки','Безопасное очищение слухового прохода после предварительного осмотра.','20 мин','Ухо',Sparkles]].map((s,id)=>({id,title:s[0],text:s[1],time:s[2],area:s[3],icon:s[4]}));
const times=['09:00','10:00','11:30','13:00','14:30','16:00','17:30'],months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],week=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const price=()=> 'Уточнить стоимость',dateText=d=>d?.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})||'';
function Brand({light=false}){return <a className={'brand '+(light?'light':'')} href="#top"><i>S</i><span><b>STAR<em>MED</em></b><small>ЛОР-клиника</small></span></a>}
function Header({book}){const[menu,setMenu]=useState(false);useEffect(()=>{document.body.classList.toggle('locked',menu);return()=>document.body.classList.remove('locked')},[menu]);return <header><div className="shell head"><Brand/><nav className={menu?'open':''}>{[['Услуги','#services'],['О клинике','#about'],['Как проходит приём','#process'],['Контакты','#contacts']].map(x=><a key={x[0]} href={x[1]} onClick={()=>setMenu(false)}>{x[0]}</a>)}<a className="phone" href={clinic.tel}><Phone/>{clinic.phone}</a><button className="btn primary mobile-book" onClick={()=>{setMenu(false);book()}}>Записаться</button></nav><button className="menu" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>}
function Hero({book}){return <main id="top"><section className="hero"><div className="shell hero-grid"><div><p className="overline"><i/>Частная ЛОР-клиника в Сатпаеве</p><h1>Когда важно<br/><em>снова чувствовать себя хорошо.</em></h1><p className="lead">Диагностика и лечение заболеваний уха, горла и носа у взрослых и детей — бережно, точно и без лишней тревоги.</p><div className="actions"><button className="btn primary large" onClick={()=>book()}>Записаться на приём <ArrowRight/></button><a href={clinic.tel}><Phone/>{clinic.phone}</a></div><div className="facts"><div><ShieldCheck/><span><b>Доказательный подход</b><small>Назначения только по показаниям</small></span></div><div><Baby/><span><b>Взрослым и детям</b><small>Спокойный и бережный приём</small></span></div></div></div><div className="visual"><div className="anatomy"><svg viewBox="0 0 520 590"><path className="profile" d="M319 69c-90-8-163 55-173 142-5 47 14 83 3 126-6 22-24 54-11 70 9 11 29 7 42 12 15 5 10 29 18 40 14 19 43 15 65 14 15 0 22 13 24 27l7 44M319 69c67 14 110 72 103 139-4 38-24 64-33 91-10 29 4 60-15 92-20 34-55 43-87 57"/><path className="organ" d="M308 169c-24-23-62-7-58 23 4 25 40 34 54 11 8-12 4-26-7-31-12-6-28 1-26 14 1 10 14 14 21 7M381 250c-23 10-40 27-52 49 22 3 40 0 54-9M329 299c-10 39-3 72 23 97M352 396c-22-8-39-5-54 10"/></svg>{[['Ухо','ear'],['Нос и пазухи','nose'],['Горло','throat']].map(x=><span className={x[1]} key={x[0]}><i/>{x[0]}</span>)}</div><a className="location" href={clinic.map} target="_blank"><MapPin/><span><small>Мы находимся</small><b>{clinic.address}</b></span><ArrowRight/></a></div></div></section></main>}
function Services({book}){return <section className="section" id="services"><div className="shell"><div className="section-head"><div><p className="overline"><i/>Услуги клиники</p><h2>Помогаем найти причину<br/>и вернуться к привычной жизни</h2></div><p>Начните с консультации. Врач проведёт осмотр и объяснит, какие обследования и процедуры действительно нужны.</p></div><div className="service-list">{services.map((s,n)=>{let I=s.icon;return <article className="service" key={s.id}><span className="num">0{n+1}</span><i className="service-icon"><I/></i><div><small>{s.area}</small><h3>{s.title}</h3><p>{s.text}</p></div><aside><span><Clock3/>{s.time}</span><b>{price()}</b></aside><button onClick={()=>book(s.id)}><ArrowRight/></button></article>})}</div><p className="note">Точная стоимость зависит от объёма диагностики и процедур. Администратор уточнит её до визита.</p></div></section>}
function About(){return <section className="section tint" id="about"><div className="shell about"><div><p className="overline"><i/>О клинике</p><h2>Медицина, в которой всё понятно</h2><p className="about-lead">STARMED — частная клиника, сфокусированная на здоровье уха, горла и носа. Здесь важны не только точность осмотра, но и то, насколько спокойно пациент чувствует себя на приёме.</p><ul>{['Объясняем диагноз простыми словами','Не назначаем процедуры без показаний','Учитываем возраст и особенности ребёнка','Составляем понятный план дальнейших действий'].map(x=><li key={x}><CircleCheck/>{x}</li>)}</ul></div><div className="principles">{[['01','Точность','Современный осмотр помогает увидеть детали и выбрать обоснованную тактику.'],['02','Бережность','Без спешки, давления и ненужного дискомфорта — особенно на детском приёме.'],['03','Диалог','Пациент понимает, что происходит, зачем назначено лечение и какой результат ожидаем.']].map(x=><article key={x[0]}><span>{x[0]}</span><div><h3>{x[1]}</h3><p>{x[2]}</p></div></article>)}</div></div></section>}
function Process({book}){return <section className="section" id="process"><div className="shell"><div className="section-head compact"><div><p className="overline"><i/>Как проходит приём</p><h2>От жалобы — к понятному решению</h2></div><button className="btn outline" onClick={()=>book()}>Выбрать время <ArrowRight/></button></div><div className="process">{[['01','Разговор','Врач уточняет симптомы, историю болезни и ваши ожидания от приёма.'],['02','Осмотр','Проверяет ЛОР-органы и при необходимости предлагает дополнительную диагностику.'],['03','План лечения','Объясняет причину симптомов, назначения и дальнейшие шаги.']].map(x=><article key={x[0]}><span>{x[0]}</span><h3>{x[1]}</h3><p>{x[2]}</p></article>)}</div></div></section>}
function Reviews(){return <section className="section reviews"><div className="shell reviews-grid"><div><p className="overline light"><i/>Впечатление от приёма</p><h2>Спокойно.<br/>Внимательно.<br/>По существу.</h2><p>Мы проектируем каждый этап визита так, чтобы пациенту было понятно, что происходит и что делать дальше.</p></div><div>{['«Врач всё объяснил простыми словами и спокойно провёл осмотр ребёнку. Ушли с чётким планом действий.»','«Понравилось, что не было лишних назначений. Сначала разобрались в причине, потом подобрали лечение.»'].map(x=><blockquote key={x}><p>{x}</p><footer><b>Демонстрационный отзыв</b><span>★★★★★</span></footer></blockquote>)}</div></div></section>}
function Contacts({book}){return <section className="section" id="contacts"><div className="shell contacts"><div><p className="overline"><i/>Контакты</p><h2>Запланируйте визит в STARMED</h2><p>Оставьте заявку онлайн или свяжитесь с администратором — поможем выбрать услугу и удобное время.</p><button className="btn primary large" onClick={()=>book()}>Записаться онлайн <ArrowRight/></button></div><div className="contact-card">{[[MapPin,'Адрес',clinic.address,clinic.map],[Phone,'Телефон',clinic.phone,clinic.tel],[Clock3,'График работы','Уточните у администратора',null],[MessageCircle,'WhatsApp','Написать администратору',clinic.wa]].map(([I,l,v,h])=>h?<a key={l} href={h} target={h.startsWith('http')?'_blank':undefined}><I/><span><small>{l}</small><b>{v}</b></span><ArrowRight/></a>:<div key={l}><I/><span><small>{l}</small><b>{v}</b></span></div>)}</div></div></section>}
function Footer(){return <footer className="footer"><div className="shell footer-grid"><Brand light/><div><h3>Навигация</h3><a href="#services">Услуги</a><a href="#about">О клинике</a><a href="#contacts">Контакты</a></div><div><h3>Связаться</h3><a href={clinic.tel}>{clinic.phone}</a><a href={clinic.wa}>WhatsApp</a><a href={clinic.insta}>Instagram</a></div><div><h3>Адрес</h3><a href={clinic.map}>{clinic.address}</a><p>Информация не является публичной офертой.</p></div></div><div className="shell copyright"><span>© 2026 STARMED</span><span>Частная ЛОР-клиника</span></div></footer>}
function Booking({ initial, close }) {
  const [step,setStep] = useState(initial == null ? 1 : 2);
  const [service,setService] = useState(initial);
  const [month,setMonth] = useState(() => new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [date,setDate] = useState(null);
  const [time,setTime] = useState('');
  const [name,setName] = useState('');
  const [phone,setPhone] = useState('');
  const [comment,setComment] = useState('');
  const [error,setError] = useState('');
  const [consent,setConsent] = useState(false);
  const [saving,setSaving] = useState(false);
  const [loading,setLoading] = useState(!demo);
  const [enabled,setEnabled] = useState(demo ? services.map(s => s.id) : []);
  const [free,setFree] = useState([]);
  const [retry,setRetry] = useState(0);
  const serviceId = 'srv-' + (service + 1);
  const day = date && [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  const days = useMemo(() => {
    const y = month.getFullYear(), m = month.getMonth();
    const pad = (new Date(y,m,1).getDay()+6)%7;
    return [...Array(pad).fill(null), ...Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>new Date(y,m,i+1))];
  },[month]);
  useEffect(() => {
    document.body.classList.add('locked');
    const controller = new AbortController();
    if (!demo) request('/api/public/services', { signal: controller.signal })
      .then(list => {
        const ids = list.map(item => Number(item.id.slice(4))-1);
        setEnabled(ids);
        if (!ids.length) setError('Сейчас нет услуг для онлайн-записи.');
        else if (initial != null && !ids.includes(initial)) {
          setStep(1); setService(null); setError('Услуга сейчас недоступна. Выберите другую.');
        }
      })
      .catch(() => { if (!controller.signal.aborted) setError('Не удалось получить услуги. Позвоните в клинику.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { controller.abort(); document.body.classList.remove('locked'); };
  },[initial]);
  useEffect(() => {
    if (step !== 3 || !day) return;
    if (demo) {
      setFree(times.filter((t,i) => !isSlotUnavailable(date,t,i,0,service)));
      return;
    }
    const controller = new AbortController();
    setLoading(true); setFree([]);
    request('/api/public/availability?' + new URLSearchParams({date:day,serviceId}), {signal:controller.signal})
      .then(list => { if (!controller.signal.aborted) setFree(list); })
      .catch(() => { if (!controller.signal.aborted) setError('Не удалось проверить расписание. Выберите дату ещё раз.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [date,day,serviceId,step,retry]);
  const next = () => {
    if (!enabled.includes(service)) return setError('Выберите доступную услугу.');
    if (step === 3 && (!date || !free.includes(time))) return setError('Выберите дату и свободное время.');
    setError(''); setStep(step+1);
  };
  const submit = async e => {
    e.preventDefault();
    if (saving) return;
    const issue = validateClient(name,phone);
    if (issue) return setError(issue);
    setSaving(true); setError('');
    try {
      if (!demo) await request('/api/public/bookings', {
        method:'POST', body:JSON.stringify({name,phone,comment,consent,serviceId,date:day,time}),
      });
      setStep(5);
    } catch (err) {
      if (err.status === 409) { setStep(3); setTime(''); setRetry(n=>n+1); }
      setError(err.status ? err.message : 'Не удалось подтвердить отправку. Свяжитесь с клиникой.');
    } finally { setSaving(false); }
  };
  return <div className="modal" onMouseDown={e=>!saving&&e.target===e.currentTarget&&close()}><div className="booking"><button className="close" disabled={saving} onClick={close}><X/></button>{step<5&&<><div className="booking-head"><div><p className="overline"><i/>Онлайн-запись</p><h2>{['','Выберите услугу','Выберите специалиста','Дата и время','Ваши данные'][step]}</h2></div><b>Шаг {step} из 4</b></div><div className="progress"><i style={{width:step*25+'%'}}/></div></>}<div className="booking-body">{step===1&&<div className="choices">{services.filter(s => enabled.includes(s.id)).map(s=>{let I=s.icon;return <button className={service===s.id?'selected':''} onClick={()=>{setService(s.id);setTime("");setDate(null);setError("")}} key={s.id}><I/><span><b>{s.title}</b><small>{s.time} · {price()}</small></span><i>{service===s.id&&<Check/>}</i></button>})}</div>}{step===2&&<button className="doctor"><i><Stethoscope/></i><span><small>Оториноларинголог</small><b>ЛОР-врач STARMED</b><p>Приём взрослых и детей</p></span><em><Check/></em></button>}{step===3&&<div className="schedule"><div className="calendar"><header><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft/></button><b>{months[month.getMonth()]} {month.getFullYear()}</b><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight/></button></header><div>{week.map(w=><span key={w}>{w}</span>)}{days.map((d,i)=>d?<button key={d} disabled={isDateUnavailable(d)} className={date?.toDateString()===d.toDateString()?'active':''} onClick={()=>{setDate(d);setTime('');setFree([]);setError('')}}>{d.getDate()}</button>:<i key={i}/>)}</div></div><div className="slots"><h3>{date?dateText(date):'Выберите дату'}</h3><p>{loading ? 'Загрузка…' : 'Доступное время (Сатпаев)'}</p><div>{times.map((t,i)=>{let busy=!date||loading||!free.includes(t);return <button key={t} disabled={busy} className={time===t?'active':''} onClick={()=>setTime(t)}>{t}{busy&&date&&!loading&&!error&&<small>занято</small>}</button>})}</div></div></div>}{step===4&&<form id="client" className="form" onSubmit={submit}><label>Ваше имя *<input value={name} onChange={e=>setName(e.target.value)} placeholder="Например, Айгуль"/></label><label>Номер телефона *<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+7 (___) ___-__-__"/></label><label>Комментарий<textarea value={comment} onChange={e=>setComment(e.target.value)} placeholder="Только организационные вопросы, без диагноза"/></label>{!demo && <label className="booking-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required/>Я согласен на обработку имени и телефона для записи на приём</label>}<aside><span><CalendarDays/>{dateText(date)}, {time}</span><b>{services[service]?.title}</b></aside></form>}{step===5&&<div className="success"><i><Check/></i><p className="overline">{demo ? "Демонстрация" : "Заявка принята"}</p><h2>{name}, запись сформирована</h2><p>{demo ? 'В демоверсии данные не отправляются.' : 'Заявка сохранена. Дождитесь подтверждения администратора.'}</p><div><b>{services[service]?.title}</b><span>{dateText(date)} · {time}</span></div><button className="btn primary large" onClick={close}>Вернуться на главную</button></div>}{error&&<p className="error">{error}</p>}</div>{step<5&&<div className="booking-foot">{step>1?<button className="btn ghost" disabled={saving} onClick={()=>{setError("");setStep(step-1)}}><ChevronLeft/>Назад</button>:<span/>}{step===4?<button form="client" disabled={saving} className="btn primary">{saving ? "Отправляем…" : "Подтвердить"} <ArrowRight/></button>:<button className="btn primary" disabled={loading || !enabled.includes(service)} onClick={next}>Продолжить <ArrowRight/></button>}</div>}</div></div>}
function App(){const[modal,setModal]=useState(false),[initial,setInitial]=useState(null);const book=(id=null)=>{setInitial(typeof id==='number'?id:null);setModal(true)};return <><Header book={book}/><Hero book={book}/><Services book={book}/><About/><Process book={book}/><Reviews/><Contacts book={book}/><Footer/>{modal&&<Booking initial={initial} close={()=>setModal(false)}/>}</>};
const crmPath = import.meta.env.BASE_URL + 'crm';
const isCrm = location.pathname === crmPath || location.pathname.startsWith(crmPath + '/');
createRoot(document.getElementById('root')).render(isCrm ? <CrmApp/> : <App/>);
