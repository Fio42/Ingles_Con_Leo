(function(){
  /* Fase 5: la explicación de cada respuesta (acierto o error) es del Profe Leo, igual que en la práctica. Estilos en línea
     para no depender de una hoja de estilos nueva en las páginas de artículos. */
  var LEO='<span class="aq-leo" style="display:flex;align-items:center;gap:6px;margin:0 0 4px;font-size:.72rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--blue,#4F6BFF)"><img src="/v2/leo/leo-profe.webp" alt="" width="22" height="22" loading="lazy" decoding="async" style="width:22px;height:22px;border-radius:50%;object-fit:cover">Profe Leo</span>';
  function init(root){
    var lists=root.querySelectorAll('.toeic-mini-opts'),answered=0,correct=0,failed=[],total=lists.length,score=root.querySelector('.toeic-mini-progress'),result=root.querySelector('.toeic-mini-result');
    if(!lists.length || !score || !result) return;
    lists.forEach(function(list,qi){
      var buttons=list.querySelectorAll('.option'),answer=Number(list.dataset.correct),feedback=list.parentNode.querySelector('.toeic-mini-fb');
      if(!buttons.length || !Number.isInteger(answer) || answer<0 || answer>=buttons.length || !feedback) return;
      buttons.forEach(function(button,index){button.addEventListener('click',function(){
        if(list.dataset.done)return;list.dataset.done='1';
        var ok=index===answer;
        buttons.forEach(function(item,itemIndex){item.disabled=true;if(itemIndex===answer)item.classList.add('correct');if(itemIndex===index&&!ok)item.classList.add('incorrect')});
        answered++;if(ok)correct++;else failed.push(qi);
        try{document.dispatchEvent(new CustomEvent('leo-article-quiz',{detail:{file:location.pathname,root:root.id,n:qi,ok:ok}}))}catch(e){}score.textContent=answered+' de '+total+' respondidas';
        feedback.innerHTML=LEO+'<strong>'+(ok?'¡Correcto! ':'Casi. ')+'</strong>'+list.dataset.explain;
        feedback.className='toeic-mini-fb show '+(ok?'ok':'bad');
        if(answered===total){result.hidden=false;result.innerHTML='<h3>Acertaste '+correct+' de '+total+'</h3><p>Revisa las explicaciones y vuelve a practicar cuando quieras.</p><a href="practica.html" class="btn btn-primary" style="width:fit-content">Practicar gratis</a>';
          try{document.dispatchEvent(new CustomEvent('leo-article-quiz-done',{detail:{file:location.pathname,root:root.id,failed:failed.slice(),correct:correct,total:total}}))}catch(e){}}
      })})
    })
  }
  document.querySelectorAll('#grammarQuiz, #comparisonQuiz, #thereQuiz, #articlesQuiz, #countableQuiz, #questionsQuiz, [data-quiz]').forEach(init);
})();
