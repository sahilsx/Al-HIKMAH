// Revision zero is insert-only in both stores. The final task marks a complete seed.
export async function guestRecords(store) {
  const lastId='demo-task-readers';
  const expandedId='demo-task-shelf-review';
  const existing=await store.list();
  if(existing.some(row=>row.kind==='tasks' && row.id===expandedId)) return existing;
  const originalComplete=existing.some(row=>row.kind==='tasks' && row.id===lastId);
  const noticeId='demo-notice-reading';
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  await store.write('notices',noticeId,{title:'Reading circle materials',type:'notice',date:day,desc:'The library desk has set aside readers for this week’s small-group lessons.'},0);
  // Reuse the original date even if an interrupted first visit is retried later.
  const savedDate=(await store.find('notices',noticeId)).data.date;
  const date=/^\d{4}-\d{2}-\d{2}$/.test(savedDate)&&Number.isFinite(Date.parse(savedDate))?savedDate:day;
  const weekday=new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'});
  const records=[
    ['classes','demo-class-reading',{title:'Qur’an Reading Circle',teacher:'Ustadha Maryam Dar',day:weekday,time:'09:00',room:'Reading room',description:'Small-group recitation and paired reading practice.'}],
    ['classes','demo-class-arabic',{title:'Arabic Foundations',teacher:'Ustad Bilal Mir',day:weekday,time:'11:30',room:'Room B',description:'Vocabulary, listening and conversation for beginning readers.'}],
    ['students','demo-student-sara',{name:'Sara Latif',classId:'demo-class-reading',guardian:'Hina Latif'}],
    ['students','demo-student-yusuf',{name:'Yusuf Amin',classId:'demo-class-reading',guardian:'Salim Amin'}],
    ['students','demo-student-inaya',{name:'Inaya Bashir',classId:'demo-class-arabic',guardian:'Rukhsana Bashir'}],
    ['books','demo-book-reader',{title:'First Arabic Reader',author:'Darasgah teaching circle',subject:'Arabic language',status:'On loan',borrower:'Yusuf Amin'}],
    ['books','demo-book-recitation',{title:'Recitation Practice Notebook',author:'Maryam Dar',subject:'Qur’an studies',status:'Available'}],
    ['fees','demo-fee-sara',{studentId:'demo-student-sara',title:'Monthly tuition',amount:'450',date,status:'Paid'}],
    ['fees','demo-fee-inaya',{studentId:'demo-student-inaya',title:'Monthly tuition',amount:'450',date,status:'Due'}],
    ['attendance',date+'_demo-student-sara',{date,studentId:'demo-student-sara',status:'Present'}],
    ['attendance',date+'_demo-student-yusuf',{date,studentId:'demo-student-yusuf',status:'Excused'}]
  ];
  const more=originalComplete?[]:records;
  const add=(kind,id,data)=>more.push([kind,'demo-'+id,data]);
  const classes=[
    ['tajweed','Tajweed Workshop','Ustadha Maryam Dar','Monday','16:00','Reading room','Practice articulation and stopping rules.'],
    ['writing','Arabic Handwriting','Ustad Farhan Shah','Tuesday','15:30','Studio','Build fluency with joined letters and short passages.'],
    ['seerah','Seerah Seminar','Ustadha Amina Qadri','Wednesday','10:00','Library','Read and discuss selected episodes from the Seerah.'],
    ['revision','Hifz Revision','Qari Imran Bhat','Thursday','08:00','Prayer hall','Review memorised passages in pairs.'],
    ['grammar','Arabic Grammar','Ustad Bilal Mir','Friday','14:00','Room B','Identify sentence patterns in short Arabic texts.'],
    ['stories','Stories and Reflection','Ustadha Amina Qadri','Saturday','11:00','Library','Read aloud and keep a reflection journal.']
  ];
  for(const [id,title,teacher,day,time,room,description] of classes)
    add('classes','class-'+id,{title,teacher,day,time,room,description});

  const learners=[
    ['Hiba Shah','Nusrat Shah','tajweed'],['Ayaan Khan','Faisal Khan','tajweed'],
    ['Safiya Mir','Iqbal Mir','writing'],['Hamza Lone','Saima Lone','writing'],
    ['Mariam Dar','Yasir Dar','seerah'],['Usman Bhat','Adil Bhat','seerah'],
    ['Rehan Wani','Saira Wani','revision'],['Aliza Amin','Khalid Amin','revision'],
    ['Danish Qadri','Nighat Qadri','grammar'],['Zoya Masood','Sameer Masood','grammar'],
    ['Nida Farooq','Lubna Farooq','stories'],['Ibrahim Zargar','Nasir Zargar','stories'],
    ['Arwa Malik','Farah Malik','reading'],['Rayyan Sofi','Irfan Sofi','arabic']
  ];
  const shiftedDate=offset=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);};
  const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const anchorDay=new Date(date+'T12:00:00Z').getUTCDay();
  for(const [index,[name,guardian,group]] of learners.entries()){
    const key=name.toLowerCase().replaceAll(' ','-'),studentId='demo-student-'+key;
    add('students','student-'+key,{name,guardian,classId:'demo-class-'+group});
    add('fees','fee-'+key,{studentId,title:index%4===0?'Course materials':'Monthly tuition',amount:index%4===0?'120':'450',date:shiftedDate(index%3===0?3:-4),status:index%3===0?'Due':'Paid'});
    const classDay=classes.find(([id])=>id===group)?.[3]||weekday;
    const daysSinceClass=(anchorDay-weekdays.indexOf(classDay)+7)%7;
    for(const week of [0,1,2]){
      const lessonDate=shiftedDate(-daysSinceClass-7*week);
      const status=(index+week)%11===0?'Excused':(index+week)%8===0?'Absent':'Present';
      more.push(['attendance',lessonDate+'_'+studentId,{studentId,date:lessonDate,status}]);
    }
  }
  for(const [id,title,author,subject,status,borrower] of [
    ['script','Joined Letters Workbook','Farhan Shah','Handwriting','On loan','Safiya Mir'],
    ['patterns','Arabic Sentence Patterns','Bilal Mir','Grammar','Available'],
    ['journal','The Reflection Journal','Amina Qadri','Reading','Available'],
    ['revision','A Companion to Daily Revision','Imran Bhat','Hifz','On loan','Rehan Wani'],
    ['sounds','Sounds of Qur’anic Arabic','Maryam Dar','Tajweed','Available'],
    ['maps','Maps for the Seerah Circle','Darasgah teaching circle','History','Available']
  ]) add('books','book-'+id,{title,author,subject,status,borrower:borrower||''});
  add('notices','notice-exhibition',{title:'Handwriting display',type:'event',date:shiftedDate(4),desc:'Families are invited to view the handwriting class portfolios in the studio.'});
  add('notices','notice-talk',{title:'Reading a Seerah map',type:'lecture',date:shiftedDate(2),desc:'Bring your map booklet to the library for a guided reading with Ustadha Amina.'});
  add('tasks','task-folders',{title:'Label the new student folders',status:'Complete',date:shiftedDate(-2)});
  add('tasks','task-portfolios',{title:'Collect handwriting portfolios',status:'Open',date:shiftedDate(2)});
  if(store.insertMissing){
    await store.insertMissing(more);
  } else {
    for(let i=0;i<more.length;i+=8)
      await Promise.all(more.slice(i,i+8).map(([kind,id,data])=>store.write(kind,id,data,0)));
  }
  if(!originalComplete) await store.write('tasks',lastId,{title:'Prepare readers for the Arabic class',date,status:'Open'},0);
  await store.write('tasks',expandedId,{title:'Review the library loan shelf',status:'Open',date:shiftedDate(3)},0);
  return store.list();
}
