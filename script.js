// script.js - Tarot application core functionality
(function(){
  // Tarot draw logic - load from data/cards.json
  let deck = [];
  
  // 从JSON文件加载卡片数据
  async function loadCards() {
    try {
      const response = await fetch('data/cards.json');
      deck = await response.json();
    } catch (error) {
      console.error('Failed to load cards data:', error);
      // 回退到默认数据 - 使用中文命名的图片文件
      deck = [
        { id: 1, name: "King", image: "public/images/国王.jpg", meaning: "Represents leadership, authority, and stability. Suggests taking charge with wisdom, making balanced decisions, and establishing clear boundaries." },
        { id: 2, name: "Queen", image: "public/images/皇后.jpg", meaning: "Embodies nurturing energy, intuition, and creativity. Encourages trusting your inner wisdom, embracing creativity, and creating harmony in relationships." },
        { id: 3, name: "Cup", image: "public/images/圣杯.jpg", meaning: "Symbolizes emotions, relationships, and love. Suggests nurturing connections, expressing feelings openly, and finding emotional fulfillment." },
        { id: 4, name: "Sun", image: "public/images/太阳.jpg", meaning: "Represents success, vitality, and happiness. Indicates optimism, growth, and new opportunities. Your efforts will likely be rewarded with positive outcomes." },
        { id: 5, name: "Fool", image: "public/images/愚者.jpg", meaning: "Signifies new beginnings and adventure. Encourages embracing the unknown with courage, trusting your journey, and taking risks for growth." },
        { id: 6, name: "Justice", image: "public/images/正义.jpg", meaning: "Symbolizes fairness, balance, and truth. Suggests making decisions based on integrity, considering all perspectives, and seeking harmony in life." }
      ];
    }
  }
  
  // 初始化时加载卡片数据
  loadCards();

  function shuffle(array){
    for(let i=array.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  window.drawTarot = function(count){
    const copy = deck.slice();
    shuffle(copy);
    return copy.slice(0,count);
  }

  // Hook for tarot page
  document.addEventListener('DOMContentLoaded', ()=>{
    const drawBtn = document.getElementById('drawBtn');
    const resetBtn = document.getElementById('resetBtn');
    const board = document.getElementById('tarotBoard');
    // deck source for animation: use the central decorative deck card if present
    const deckEl = document.querySelector('.deck-row .deck-card') || document.getElementById('tarotDeck');
    let isDrawing = false;
    let deckShuffled = null;
    let drawPointer = 0; // next slot index to fill

    function clearSlots(){
      const slots = board.querySelectorAll('.slot');
      slots.forEach(s=> s.innerHTML = '');
    }

    function renderPlaceholders(){
      // 添加null检查，避免在没有塔罗牌元素的页面报错
      if(!board) return;
      
      const slots = board.querySelectorAll('.slot');
      slots.forEach(s=>{
        if(!s.querySelector('.placeholder')){
          const ph = document.createElement('div');
          ph.className = 'card back placeholder';
          ph.setAttribute('aria-hidden','true');
          s.appendChild(ph);
        }
      });
    }

    // animate a flying card from deck to slot, then reveal
    async function animateDraw(cardData, slotEl, delay){
      return new Promise(resolve=>{
        const deckRect = deckEl.getBoundingClientRect();
        const slotRect = slotEl.getBoundingClientRect();

        const fly = document.createElement('div');
        fly.className = 'card-back flying';
        fly.style.position = 'absolute';
        fly.style.left = (deckRect.left + deckRect.width/2 - 80) + 'px';
        fly.style.top = (deckRect.top + deckRect.height/2 - 130) + 'px';
        fly.style.width = '160px';
        fly.style.height = '260px';
        fly.style.zIndex = 9999;
        document.body.appendChild(fly);

        // compute translation
        const dx = slotRect.left + slotRect.width/2 - (deckRect.left + deckRect.width/2);
        const dy = slotRect.top + slotRect.height/2 - (deckRect.top + deckRect.height/2);

        // start placeholder fade/scale to hint incoming card
        try{
          const placeholderEl = slotEl.querySelector('.placeholder');
          if(placeholderEl) placeholderEl.classList.add('fading');
        }catch(e){}

        // flight animation
        fly.animate([
          { transform: 'translate(0px,0px) rotate(0deg)', opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) rotate(360deg)`, opacity: 1 }
        ], { duration: 700 + delay, easing: 'cubic-bezier(.22,.9,.25,1)', fill: 'forwards' });

        // after flight, perform flip in slot
        setTimeout(()=>{
          // remove flyer
          if(fly && fly.parentNode) fly.parentNode.removeChild(fly);
          // remove placeholder in slot (if present) so the revealed card replaces it
          const ph = slotEl.querySelector('.placeholder');
          if(ph && ph.parentNode) ph.parentNode.removeChild(ph);

          // create reveal card inside slot
          const revealed = document.createElement('div');
          revealed.className = 'card revealed flip';
          revealed.style.width = '160px';
          revealed.style.height = '260px';
          revealed.style.display = 'flex';
          revealed.style.alignItems = 'center';
          revealed.style.justifyContent = 'center';
          revealed.style.perspective = '900px';

          const face = document.createElement('div');
          face.className = 'card-face';
          face.textContent = '';
          // 确保显示有图片的卡片
          if(cardData && cardData.image) {
            face.style.backgroundImage = `url("${cardData.image}")`;
            face.style.backgroundSize = '100% 100%';
            face.style.backgroundPosition = 'center';
          } else {
            face.style.backgroundImage = `url("public/images/4.jpg")`;
            face.style.backgroundSize = '100% 100%';
            face.style.backgroundPosition = 'center';
          }
          // 确保图片正确显示，避免空白
          face.style.backgroundRepeat = 'no-repeat';
          face.style.border = '1px solid rgba(0,0,0,0.06)';
          face.style.color = '#311b92';
          face.style.fontSize = '18px';
          face.style.letterSpacing = '0.6px';
          face.style.textAlign = 'center';
          face.style.padding = '12px';

          revealed.appendChild(face);
          slotEl.appendChild(revealed);

          // Use CSS keyframe-based flip for consistency across slots
          revealed.classList.add('flip-in');
          // 不显示任何文本，只显示图片
          setTimeout(()=>{ 
            face.textContent = ''; 
          }, 200);

          // finish
          setTimeout(()=> resolve(), 720);
        }, 740 + delay);
      });
    }

    // ensure placeholders are present initially only if board exists
    if(board) renderPlaceholders();

    // prepare love-reading view state
    const slotsContainer = document.querySelector('.slots');
    let loveViewEl = null;

    // Generate love analysis based on card names
    function generateLoveAnalysis(cardNames) {
      // Check if specific cards are in the selection
      const hasCard = (cardName) => cardNames.some(name => name === cardName);
      
      // Generate personalized analysis based on different card combinations
      if (hasCard("King") && hasCard("Queen")) {
        return "A powerful partnership with balanced leadership and nurturing energy. Your relationship has strong foundations with complementary strengths. Focus on open communication and mutual respect.";
      } else if (hasCard("King") && hasCard("Cup")) {
        return "Time to balance leadership with emotional awareness in your relationship. Provide stability while remaining emotionally present to strengthen your bond.";
      } else if (hasCard("Queen") && hasCard("Cup")) {
        return "Deep emotional connection and nurturing energy. Your intuition helps create harmony. Embrace giving and receiving love equally for fulfillment.";
      } else if (hasCard("Sun") && hasCard("Cup")) {
        return "Very positive combination indicating happiness and emotional fulfillment. Your relationship is bathed in positivity and mutual growth.";
      } else if (hasCard("King")) {
        return "Time for leadership in your relationship. Take charge with sensitivity, establish clear boundaries, and guide your connection forward.";
      } else if (hasCard("Queen")) {
        return "Trust your intuition and nurturing abilities. Create harmony by balancing your needs with your partner's, fostering emotional growth together.";
      } else if (hasCard("Cup")) {
        return "Focus on emotional aspects of your relationship. Express feelings openly and nurture your connection to deepen intimacy.";
      } else if (hasCard("Sun")) {
        return "Excellent sign for happiness and growth. Your relationship is filled with joy and optimism, with both partners thriving together.";
      } else if (hasCard("Fool")) {
        return "New beginnings entering your love life. Embrace spontaneity, trust your journey, and be open to new romantic possibilities.";
      } else if (hasCard("Justice")) {
        return "Evaluate fairness in your relationship. Ensure mutual respect and honest communication for a balanced and harmonious connection.";
      } else if (cardNames.length >= 3) {
        // General analysis for three cards, mentioning specific card names
        return "These cards suggest growth and deeper connection in your love life. Embrace their combined wisdom for more authentic relationships.";
      } else {
        // General analysis
        return "Love requires patience and mutual effort. Trust your intuition, communicate openly, and grow together through each experience.";
      }
    }
    
    // Generate career analysis based on card names
    function generateCareerAnalysis(cardNames) {
      const hasCard = (cardName) => cardNames.some(name => name === cardName);
      
      if (hasCard("King") && hasCard("Sun")) {
        return "Excellent period for career advancement and leadership opportunities. Your confidence and positive energy will attract success.";
      } else if (hasCard("Queen") && hasCard("Justice")) {
        return "Time to bring balance and fairness to your professional life. Your intuition and ability to see both sides will lead to harmony.";
      } else if (hasCard("Fool") && hasCard("Cup")) {
        return "Consider new creative career paths that align with your passions. This is a time for following your heart professionally.";
      } else if (hasCard("King")) {
        return "Opportunity to demonstrate leadership qualities. Take charge of projects with wisdom and confidence to advance your career.";
      } else if (hasCard("Queen")) {
        return "Your intuitive and nurturing approach will be valuable professionally. Focus on creating harmony in your workplace.";
      } else if (hasCard("Cup")) {
        return "Seek career paths that fulfill you emotionally. Work that aligns with your values will bring greater satisfaction.";
      } else if (hasCard("Sun")) {
        return "Positive time for career success and recognition. Your efforts will be rewarded; embrace new opportunities confidently.";
      } else if (hasCard("Fool")) {
        return "Time for professional adventure and new beginnings. Be open to unexpected career paths that may lead to growth.";
      } else if (hasCard("Justice")) {
        return "Ensure fairness in your work relationships and decisions. Balance your professional responsibilities with personal values.";
      } else if (cardNames.length >= 3) {
        return "These cards suggest a period of professional growth and self-discovery. Embrace new challenges and opportunities for advancement.";
      } else {
        return "Your career path is influenced by your choices and mindset. Stay focused, follow your strengths, and remain open to growth.";
      }
    }
    
    // Generate study analysis based on card names
    function generateStudyAnalysis(cardNames) {
      const hasCard = (cardName) => cardNames.some(name => name === cardName);
      
      if (hasCard("King") && hasCard("Queen")) {
        return "Excellent balance of structure and intuition in your studies. Combine logical thinking with creative approaches for best results.";
      } else if (hasCard("Sun") && hasCard("Justice")) {
        return "Clarity and focus will lead to academic success. Your organized approach and positive mindset create ideal learning conditions.";
      } else if (hasCard("Fool") && hasCard("Cup")) {
        return "Embrace creative learning methods and follow subjects that inspire you emotionally for deeper understanding.";
      } else if (hasCard("King")) {
        return "Take a structured, disciplined approach to your studies. Organization and clear goals will enhance your learning.";
      } else if (hasCard("Queen")) {
        return "Trust your intuition when studying. Connect emotionally with your subjects and use creative techniques to enhance retention.";
      } else if (hasCard("Cup")) {
        return "Focus on subjects that spark your passion. Emotional engagement leads to better comprehension and enjoyment of learning.";
      } else if (hasCard("Sun")) {
        return "Your academic efforts will shine brightly. Stay positive and confident in your abilities for successful learning outcomes.";
      } else if (hasCard("Fool")) {
        return "Be open to new learning experiences and approaches. Don't fear making mistakes as they are valuable learning opportunities.";
      } else if (hasCard("Justice")) {
        return "Balance different subjects and study methods. Fairly allocate your time and energy for comprehensive learning.";
      } else if (cardNames.length >= 3) {
        return "These cards indicate a period of intellectual growth. Approach your studies with both enthusiasm and discipline for optimal results.";
      } else {
        return "Your commitment and attitude toward learning will determine your academic success. Stay curious and persistent in your educational journey.";
      }
    }
    
    // Generate life analysis based on card names
    function generateLifeAnalysis(cardNames) {
      const hasCard = (cardName) => cardNames.some(name => name === cardName);
      
      if (hasCard("Sun") && hasCard("Cup")) {
        return "Your life is filled with positivity and emotional fulfillment. Enjoy this period of happiness and abundance.";
      } else if (hasCard("King") && hasCard("Justice")) {
        return "Time to establish structure and balance in your life. Make decisions with wisdom and fairness for overall well-being.";
      } else if (hasCard("Queen") && hasCard("Fool")) {
        return "Balance your nurturing side with spontaneity. Take time for self-care while embracing new life experiences.";
      } else if (hasCard("King")) {
        return "Assume responsibility for shaping your life direction. Set clear goals and take decisive action to achieve them.";
      } else if (hasCard("Queen")) {
        return "Nurture all areas of your life, including relationships, personal growth, and creativity. Trust your intuition for guidance.";
      } else if (hasCard("Cup")) {
        return "Focus on emotional well-being and meaningful connections. Express your feelings and seek fulfillment in your interactions.";
      } else if (hasCard("Sun")) {
        return "A bright and positive period in your life. Embrace joy, optimism, and new opportunities that come your way.";
      } else if (hasCard("Fool")) {
        return "New life adventures await. Approach them with openness and courage, trusting that the journey itself has value.";
      } else if (hasCard("Justice")) {
        return "Seek balance in all areas of your life. Evaluate your priorities and ensure fairness in your relationships and commitments.";
      } else if (cardNames.length >= 3) {
        return "These cards suggest a time of growth and transformation in your life. Embrace change with courage and maintain balance.";
      } else {
        return "Your life is a journey of continuous learning. Stay present, make conscious choices, and find joy in each moment.";
      }
    }

    function createView(title, viewType, analysisFunction) {
      // Store view element in the appropriate variable
      let viewEl;
      
      // 先移除所有现有的解读视图
      const existingViews = document.querySelectorAll('.love-view');
      existingViews.forEach(view => view.remove());
      
      if(viewType === 'love') {
        loveViewEl = null; // 重置loveViewEl以便可以创建新的视图
        viewEl = loveViewEl = document.createElement('div');
      } else {
        viewEl = document.createElement('div');
      }
      
      viewEl.className = 'love-view';

      // Add title with bold English format
      const titleEl = document.createElement('h2');
      titleEl.className = 'view-title';
      titleEl.innerHTML = `<strong>${title}</strong>`;
      viewEl.appendChild(titleEl);

      // pick three cards for the reading — specifically from cards that have images
      const imageCards = deck.filter(d => d.image);
      // simple sampler without replacement
      function sample(arr, n){
        const copy = arr.slice();
        for(let i = copy.length-1;i>0;i--){
          const j = Math.floor(Math.random()*(i+1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy.slice(0,n);
      }
      const cards = sample(imageCards, 3);
      
      // Hide slot placeholders for all view types
      if(slotsContainer) {
        slotsContainer.style.display = 'none';
      }

      // build cards row
      const cardsRow = document.createElement('div');
      cardsRow.className = 'cards-row';

      cards.forEach((c, i) => {
        const lc = document.createElement('div');
        lc.className = 'love-card';

        const thumb = document.createElement('div');
        thumb.className = 'thumb';
        // prefer per-card image if available
        if(c.image){
          thumb.style.backgroundImage = `url("${c.image}")`;
        } else {
          thumb.style.backgroundImage = 'url("public/images/4.jpg")';
        }

        const meaning = document.createElement('div');
        meaning.className = 'meaning';
        // 使用从JSON加载的真实释义
        meaning.textContent = `${c.name}：${c.meaning || '暂无释义'}`;

        lc.appendChild(thumb);
        lc.appendChild(meaning);
        cardsRow.appendChild(lc);
      });

      viewEl.appendChild(cardsRow);

      const combined = document.createElement('div');
      combined.className = 'combined-meaning';
      // Generate analysis based on the provided function
      const cardNames = cards.map(x=>x.name);
      const analysis = analysisFunction(cardNames);
      combined.innerHTML = `<strong>Overall Interpretation:</strong> ${cardNames.join(', ')} — ${analysis}`;
      viewEl.appendChild(combined);

      // Add close button
      const closeBtn = document.createElement('button');
      closeBtn.className = 'close-btn';
      closeBtn.textContent = 'Close';
      closeBtn.addEventListener('click', () => {
        // 直接移除视图，保留已抽出的卡牌状态
        viewEl.remove();
        // 重新显示卡槽位
        if(slotsContainer) slotsContainer.style.display = 'flex';
        // 重新启用draw按钮
        if(drawBtn) drawBtn.disabled = false;
      });
      viewEl.appendChild(closeBtn);

      // Append to stage
      const stage = document.querySelector('.tarot-stage');
      if(stage) stage.appendChild(viewEl);

      // disable draw while in any view
      if(drawBtn) {
        drawBtn.disabled = true;
      }
    }
    
    function showLoveView() {
      createView('Love Reading', 'love', generateLoveAnalysis);
    }
    
    function showCareerView() {
      createView('Career Reading', 'career', generateCareerAnalysis);
    }
    
    function showStudyView() {
      createView('Study Reading', 'study', generateStudyAnalysis);
    }
    
    function showLifeView() {
      createView('Life Reading', 'life', generateLifeAnalysis);
    }
    
    function hideLoveView(){
      if(!loveViewEl) return;
      loveViewEl.remove();
      loveViewEl = null;
      if(slotsContainer) slotsContainer.style.display = 'flex';
      // restore draw state
      if(drawBtn) drawBtn.disabled = false;
      // 不再恢复占位符，保留已抽出的卡牌状态
    }

    if(drawBtn && deckEl){
      const slots = Array.from(board.querySelectorAll('.slot'));

      async function doDrawSingle(){
        if(isDrawing) return;
        // if all slots filled, do nothing
        if(drawPointer >= slots.length) return;

        // 初始化牌组 - 使用所有有图片的卡片
        if(!deckShuffled){ 
          const filteredCards = deck.filter(card => card.image);
          deckShuffled = shuffle(filteredCards); 
          drawPointer = 0; 
        }

        const card = deckShuffled[drawPointer];
        if(!card) return;

        isDrawing = true;
        drawBtn.disabled = true;
        try{
          await animateDraw(card, slots[drawPointer], 0);
          drawPointer += 1;
        }finally{
          isDrawing = false;
          // re-enable button only if there are remaining slots
          drawBtn.disabled = drawPointer >= slots.length;
        }
      }

      drawBtn.addEventListener('click', doDrawSingle);
      // deck is visual-only (non-interactive); drawing is triggered via the Draw button
    }

    if(resetBtn){
      resetBtn.addEventListener('click', ()=>{
        // if love view active, hide it
        hideLoveView();
        // 移除所有解读视图
        const existingViews = document.querySelectorAll('.love-view');
        existingViews.forEach(view => view.remove());
        clearSlots();
        // restore placeholder visuals after reset
        renderPlaceholders();
        // 重新显示卡槽位
        if(slotsContainer) {
          slotsContainer.style.display = 'flex';
        }
        // reset drawing state
        deckShuffled = null;
        drawPointer = 0;
        if(drawBtn) drawBtn.disabled = false;
      });
    }

    // Love button handler: show the love-reading replacement view
    const loveBtn = document.getElementById('loveBtn');
    if(loveBtn){
      loveBtn.addEventListener('click', (e)=>{
        e.preventDefault();
        // 只移除现有视图，不重置卡牌状态
        const existingViews = document.querySelectorAll('.love-view');
        existingViews.forEach(view => view.remove());
        showLoveView();
      });
    }
    
    // Add event listeners for other reading buttons
    const careerBtn = document.getElementById('careerBtn');
    const studyBtn = document.getElementById('studyBtn');
    const lifeBtn = document.getElementById('lifeBtn');
    
    if(careerBtn) {
      careerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        // 只移除现有视图，不重置卡牌状态
        const existingViews = document.querySelectorAll('.love-view');
        existingViews.forEach(view => view.remove());
        showCareerView();
      });
    }
    
    if(studyBtn) {
      studyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        // 只移除现有视图，不重置卡牌状态
        const existingViews = document.querySelectorAll('.love-view');
        existingViews.forEach(view => view.remove());
        showStudyView();
      });
    }
    
    if(lifeBtn) {
      lifeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        // 只移除现有视图，不重置卡牌状态
        const existingViews = document.querySelectorAll('.love-view');
        existingViews.forEach(view => view.remove());
        showLifeView();
      });
    }
  });
  
  // Search functionality
  document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('searchDiviner');
    const searchSuggestions = document.getElementById('searchSuggestions');
    const searchBtn = document.getElementById('searchBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    
    // 确保搜索元素存在
    if (!searchInput || !searchSuggestions) return;
    
    // 存储加载的占卜师数据
      let divinersData = [];
    
    // 加载占卜师数据
    async function loadDiviners() {
      try {
        const response = await fetch('data/diviners.json');
        if (!response.ok) throw new Error('Failed to load diviners');
        divinersData = await response.json();
        console.log('Diviners data loaded successfully');
      } catch (error) {
        console.error('Error loading diviners data:', error);
      }
    }
    
    // 立即加载数据
    loadDiviners();
    
    // 清除搜索建议
    function clearSuggestions() {
      searchSuggestions.innerHTML = '';
      searchSuggestions.style.display = 'none';
    }
    
    // 显示搜索建议
    function showSuggestions(matches) {
      clearSuggestions();
      
      if (matches.length === 0) {
        searchSuggestions.style.display = 'none';
        return;
      }
      
      matches.forEach(diviner => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `diviner.html?id=${diviner.id}`;
        a.textContent = diviner.name;
        a.style.display = 'block';
        a.style.padding = '8px 12px';
        a.style.textDecoration = 'none';
        a.style.color = '#333';
        
        a.onmouseover = function() {
          this.style.backgroundColor = '#f0f0f0';
        };
        
        a.onmouseout = function() {
          this.style.backgroundColor = 'transparent';
        };
        
        a.onclick = function() {
          clearSuggestions();
        };
        
        li.appendChild(a);
        searchSuggestions.appendChild(li);
      });
      
      searchSuggestions.style.display = 'block';
    }
    
    // 创建和显示未找到弹窗
    function showNotFoundModal() {
      // 检查是否已存在模态框
      let modal = document.getElementById('notFoundModal');
      
      if (!modal) {
        // 创建新的模态框
        modal = document.createElement('div');
        modal.id = 'notFoundModal';
        modal.style.cssText = `
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0,0,0,0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
        `;
        
        const modalContent = document.createElement('div');
        modalContent.style.cssText = `
          background-color: white;
          padding: 20px;
          border-radius: 8px;
          text-align: center;
          max-width: 400px;
          width: 90%;
        `;
        
        const message = document.createElement('p');
        message.textContent = 'Sorry, this person is lost in the mystical world';
        message.style.marginBottom = '20px';
        
        const closeBtn = document.createElement('button');
        closeBtn.textContent = 'Close';
        closeBtn.style.cssText = `
          padding: 8px 16px;
          background-color: #333;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        `;
        
        closeBtn.onclick = function() {
          modal.style.display = 'none';
        };
        
        modalContent.appendChild(message);
        modalContent.appendChild(closeBtn);
        modal.appendChild(modalContent);
        document.body.appendChild(modal);
      } else {
        modal.style.display = 'flex';
      }
    }
    
    // 执行搜索
    function performSearch() {
      const query = searchInput.value.trim().toLowerCase();
      if (!query) {
        clearSuggestions();
        return;
      }
      
      // 先过滤出匹配的结果
      const matches = divinersData.filter(diviner => 
        diviner.name.toLowerCase().includes(query) || 
        (diviner.specialty && diviner.specialty.toLowerCase().includes(query))
      );
      
      // 对结果进行排序，将以搜索字符串开头的结果排在前面
      const sortedMatches = matches.sort((a, b) => {
        const aNameLower = a.name.toLowerCase();
        const bNameLower = b.name.toLowerCase();
        
        // 检查是否以查询字符串开头
        const aStartsWith = aNameLower.startsWith(query);
        const bStartsWith = bNameLower.startsWith(query);
        
        // 以查询字符串开头的排在前面
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;
        
        // 其他情况按名称字母顺序排序
        return aNameLower.localeCompare(bNameLower);
      });
      
      if (sortedMatches.length === 0) {
        showNotFoundModal();
        clearSuggestions();
      } else if (sortedMatches.length === 1) {
        // 只有一个匹配结果，直接跳转到详情页
        window.location.href = `diviner.html?id=${sortedMatches[0].id}`;
      } else {
        // 多个匹配结果，显示建议列表
        showSuggestions(sortedMatches);
      }
    }
    
    // 输入框输入事件
    searchInput.addEventListener('input', function() {
      const query = this.value.trim().toLowerCase();
      
      if (!query) {
        clearSuggestions();
        return;
      }
      
      // 先过滤出匹配的结果
      const matches = divinersData.filter(diviner => 
        diviner.name.toLowerCase().includes(query) || 
        (diviner.specialty && diviner.specialty.toLowerCase().includes(query))
      );
      
      // 对结果进行排序，将以搜索字符串开头的结果排在前面
      const sortedMatches = matches.sort((a, b) => {
        const aNameLower = a.name.toLowerCase();
        const bNameLower = b.name.toLowerCase();
        
        // 检查是否以查询字符串开头
        const aStartsWith = aNameLower.startsWith(query);
        const bStartsWith = bNameLower.startsWith(query);
        
        // 以查询字符串开头的排在前面
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;
        
        // 其他情况按名称字母顺序排序
        return aNameLower.localeCompare(bNameLower);
      });
      
      if (sortedMatches.length > 0) {
        showSuggestions(sortedMatches);
      } else {
        clearSuggestions();
      }
    });
    
    // 回车键搜索
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        performSearch();
      }
    });
    
    // 搜索按钮点击事件
    if (searchBtn) {
      searchBtn.addEventListener('click', function() {
        performSearch();
      });
    }
    
    // 取消按钮点击事件
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function() {
        searchInput.value = '';
        clearSuggestions();
        searchInput.focus();
      });
    }
    
    // 点击页面其他地方关闭建议列表
    document.addEventListener('click', function(e) {
      if (!searchSuggestions.contains(e.target) && 
          e.target !== searchInput && 
          e.target !== searchBtn && 
          e.target !== cancelBtn) {
        clearSuggestions();
      }
    });
  });
  
  // Community page post editor functionality
  document.addEventListener('DOMContentLoaded', function() {
    const newPostBox = document.getElementById('newPostBox');
    const postModal = document.getElementById('postModal');
    const cancelPostBtn = document.getElementById('cancelPostBtn');
    const submitPostBtn = document.getElementById('submitPostBtn');
    
    if (newPostBox && postModal && cancelPostBtn && submitPostBtn) {
      // Get the textarea element
      const postTextarea = newPostBox.querySelector('textarea');
      
      // Only show modal when clicking directly on the textarea
      if (postTextarea) {
        // Ensure event listener works correctly with readonly textarea
        postTextarea.addEventListener('click', function() {
          // Set display to flex to show the modal
          postModal.style.display = 'flex';
          // Center the content within the modal
          postModal.style.justifyContent = 'center';
          postModal.style.alignItems = 'center';
          // Focus on title input when modal opens
          setTimeout(() => {
            const postTitle = document.getElementById('postTitle');
            if (postTitle) postTitle.focus();
          }, 100);
        });
      }
      
      // Close modal when clicking cancel
      cancelPostBtn.addEventListener('click', function() {
        postModal.style.display = 'none';
        // Clear inputs
        const postTitle = document.getElementById('postTitle');
        const postContent = document.getElementById('postContent');
        if (postTitle) postTitle.value = '';
        if (postContent) postContent.value = '';
      });
      
      // Function to add new post to the page
      function addNewPost(title, content) {
        // Create post element
        const postElement = document.createElement('div');
        postElement.className = 'post';
        // Add unique ID for user posts (so we can identify and delete them)
        postElement.id = 'user-post-' + Date.now();
        postElement.dataset.isUserPost = 'true';
        postElement.style.cssText = 'background:#fff;padding:20px;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,0.08);margin-bottom:20px;opacity:0;transform:translateY(20px);transition:opacity 0.3s ease, transform 0.3s ease;';
        
        // Get current time
        const now = new Date();
        const timeString = '刚刚';
        
        // Create post HTML with delete button for user's own posts
        postElement.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
            <div style="display:flex;align-items:center;">
              <div style="width:40px;height:40px;background:#FFEB3B;border-radius:50%;display:flex;align-items:center;justify-content:center;margin-right:12px;">✨</div>
              <div>
                <h3 style="margin:0;font-weight:bold;color:#333;">${title}</h3>
                <div style="font-size:12px;color:#999;margin-top:2px;">我 · ${timeString}</div>
              </div>
            </div>
            <button class="delete-post-btn" style="background:none;border:none;color:#ff4757;cursor:pointer;padding:4px 8px;border-radius:4px;display:none;transition:all 0.2s ease;">
              删除
            </button>
          </div>
          <p style="color:#555;line-height:1.6;margin-bottom:12px;">${content}</p>
          <div style="display:flex;gap:16px;font-size:14px;color:#999;">
            <span class="like-btn" style="cursor:pointer;">0 赞</span>
            <span class="comment-btn" style="cursor:pointer;">0 评论</span>
            <span style="cursor:pointer;">分享</span>
          </div>
        `;
        
        // Find the container where posts are displayed
        const postsContainer = document.querySelector('.post') ? 
                              document.querySelector('.post').parentElement : 
                              document.getElementById('newPostBox').nextElementSibling;
        
        // Insert new post at the beginning
        if (postsContainer) {
          // Insert before the first child if there are existing posts
          if (postsContainer.firstChild) {
            postsContainer.insertBefore(postElement, postsContainer.firstChild);
          } else {
            postsContainer.appendChild(postElement);
          }
          
          // Trigger animation
          setTimeout(() => {
            postElement.style.opacity = '1';
            postElement.style.transform = 'translateY(0)';
          }, 10);
          
          // Set up interactions for the new post
          setupPostInteractions(postElement);
        }
      }
      
      // Set up post interactions (likes, comments)
      function setupPostInteractions(postElement) {
        // Check if this is a user's own post
        const isUserPost = postElement.dataset.isUserPost === 'true';
        
        // Delete button functionality (for user's own posts only)
        if (isUserPost) {
          const deleteBtn = postElement.querySelector('.delete-post-btn');
          if (deleteBtn) {
            // Show delete button on hover
            postElement.addEventListener('mouseenter', function() {
              deleteBtn.style.display = 'block';
            });
            
            postElement.addEventListener('mouseleave', function() {
              deleteBtn.style.display = 'none';
            });
            
            // Delete post functionality
            deleteBtn.addEventListener('click', function(e) {
              e.stopPropagation();
              
              // Confirm deletion
              if (confirm('确定要删除这条帖子吗？')) {
                // Add fade out animation
                postElement.style.opacity = '0';
                postElement.style.height = '0';
                postElement.style.marginBottom = '0';
                postElement.style.padding = '0';
                postElement.style.overflow = 'hidden';
                postElement.style.transition = 'all 0.3s ease';
                
                // Remove element after animation
                setTimeout(() => {
                  if (postElement.parentNode) {
                    postElement.parentNode.removeChild(postElement);
                  }
                }, 300);
              }
            });
          }
        }
        
        // Like button functionality
        const likeBtn = postElement.querySelector('.like-btn');
        if (likeBtn) {
          likeBtn.addEventListener('click', function() {
            const currentLikes = parseInt(likeBtn.textContent);
            const isLiked = likeBtn.style.color === '#e91e63';
            
            if (isLiked) {
              likeBtn.textContent = `${currentLikes - 1} 赞`;
              likeBtn.style.color = '';
            } else {
              likeBtn.textContent = `${currentLikes + 1} 赞`;
              likeBtn.style.color = '#e91e63';
              
              // Add animation effect
              likeBtn.style.transform = 'scale(1.2)';
              setTimeout(() => {
                likeBtn.style.transform = 'scale(1)';
              }, 200);
            }
          });
        }
        
        // Comment button functionality
        const commentBtn = postElement.querySelector('.comment-btn');
        if (commentBtn) {
          commentBtn.addEventListener('click', function() {
            // Find or create comment section
            let commentSection = postElement.querySelector('.comment-section');
            
            if (!commentSection) {
              // Create comment section
              commentSection = document.createElement('div');
              commentSection.className = 'comment-section';
              commentSection.style.cssText = 'margin-top:16px;padding-top:16px;border-top:1px solid #eee;display:none;';
              
              // Add comment input and list
              commentSection.innerHTML = `
                <div style="display:flex;margin-bottom:12px;">
                  <input 
                    type="text" 
                    placeholder="写下你的评论..." 
                    style="flex:1;padding:8px;border:1px solid #ddd;border-radius:20px;outline:none;"
                    class="comment-input"
                  >
                  <button 
                    style="margin-left:8px;padding:8px 16px;background:#2196F3;color:white;border:none;border-radius:20px;cursor:pointer;"
                    class="submit-comment-btn"
                  >
                    发送
                  </button>
                </div>
                <div class="comments-list"></div>
              `;
              
              postElement.appendChild(commentSection);
              
              // Set up comment submission
              const commentInput = commentSection.querySelector('.comment-input');
              const submitCommentBtn = commentSection.querySelector('.submit-comment-btn');
              const commentsList = commentSection.querySelector('.comments-list');
              
              if (commentInput && submitCommentBtn && commentsList) {
                function submitComment() {
                  const commentText = commentInput.value.trim();
                  if (commentText) {
                    // Create comment element
                    const commentElement = document.createElement('div');
                    commentElement.style.cssText = 'display:flex;margin-bottom:8px;opacity:0;transform:translateY(10px);transition:opacity 0.2s ease, transform 0.2s ease;';
                    commentElement.innerHTML = `
                      <div style="width:24px;height:24px;background:#E0F7FA;border-radius:50%;display:flex;align-items:center;justify-content:center;margin-right:8px;font-size:12px;">👤</div>
                      <div style="flex:1;">
                        <div style="font-size:12px;color:#333;font-weight:bold;">我</div>
                        <div style="font-size:14px;color:#555;line-height:1.4;">${commentText}</div>
                      </div>
                      <div style="font-size:12px;color:#999;">刚刚</div>
                    `;
                    
                    commentsList.appendChild(commentElement);
                    
                    // Trigger animation
                    setTimeout(() => {
                      commentElement.style.opacity = '1';
                      commentElement.style.transform = 'translateY(0)';
                    }, 10);
                    
                    // Update comment count
                    const currentComments = parseInt(commentBtn.textContent);
                    commentBtn.textContent = `${currentComments + 1} 评论`;
                    
                    // Clear input
                    commentInput.value = '';
                  }
                }
                
                submitCommentBtn.addEventListener('click', submitComment);
                
                // Allow pressing Enter to submit comment
                commentInput.addEventListener('keydown', function(e) {
                  if (e.key === 'Enter') {
                    submitComment();
                  }
                });
              }
            }
            
            // Toggle visibility
            if (commentSection.style.display === 'none') {
              commentSection.style.display = 'block';
              // Focus on input
              const commentInput = commentSection.querySelector('.comment-input');
              if (commentInput) commentInput.focus();
            } else {
              commentSection.style.display = 'none';
            }
          });
        }
      }
      
      // Submit post functionality
      submitPostBtn.addEventListener('click', function() {
        const postTitle = document.getElementById('postTitle');
        const postContent = document.getElementById('postContent');
        
        if (postTitle && postContent) {
          const title = postTitle.value.trim();
          const content = postContent.value.trim();
          
          if (title && content) {
            // Add new post to the page
            addNewPost(title, content);
            
            // Close modal and clear inputs
            postModal.style.display = 'none';
            postTitle.value = '';
            postContent.value = '';
          } else {
            alert('请输入标题和内容');
          }
        }
      });
      
      // Close modal when clicking outside the modal content
      postModal.addEventListener('click', function(e) {
        if (e.target === postModal) {
          postModal.style.display = 'none';
          // Clear inputs
          const postTitle = document.getElementById('postTitle');
          const postContent = document.getElementById('postContent');
          if (postTitle) postTitle.value = '';
          if (postContent) postContent.value = '';
        }
      });
      
      // Allow pressing Escape to close modal
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && postModal.style.display === 'flex') {
          postModal.style.display = 'none';
          // Clear inputs
          const postTitle = document.getElementById('postTitle');
          const postContent = document.getElementById('postContent');
          if (postTitle) postTitle.value = '';
          if (postContent) postContent.value = '';
        }
      });
    }
  });
})();
