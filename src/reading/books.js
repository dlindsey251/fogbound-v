import forest from './assets/forest.webp';
import cabin from './assets/cabin.webp';
import camp from './assets/camp.webp';
import dolls from './assets/dolls.webp';
import riders from './assets/riders.webp';
import bike from './assets/bicycle.webp';
import ben from './ben.json';
import nested from './nested-dolls.json';
import mother from './mother.json';
import duel from './1821.json';
import { wordsHook, wordsScene } from './words';

export const books = {
  ben: {
    title:'Ben’s Story', image:forest, lead:bike, text:ben, time:'7 min read', next:'fog',
    hook:'Ten years after his sister disappeared, Ben returns to the woods to say goodbye. This time, the woods answer.',
  },
  fog: {
    title:'What Lies in the Fog', image:cabin, id:'entry1', format:'Audiobook + PDF',
    hook:'Five strangers take shelter in a cabin. Saying a single name could bring the creatures outside straight to their door.',
    sample:'A Mother’s Warning', text:mother, time:'1 min read',
    contents:'The full 39-minute audiobook in MP3 and the illustrated book in PDF.',
    pdf:'/What%20Lies%20In%20The%20Fog-%20Veil.pdf',
    audio:'/What%20lies%20in%20the%20fog%20audio%20.mp3',
  },
  nested: {
    title:'Nested Dolls', image:dolls, lead:riders, format:'Free short story', next:'west', text:nested, time:'8 min read',
    hook:'Two young gunslingers talk about heaven on their way to kill a pair of witches. Then they hear a tap beneath the floorboards.',
  },
  west: {
    title:'18:21', image:camp, id:'18-21', format:'Story collection · PDF',
    hook:wordsHook, scene:wordsScene,
    sample:'18:21', text:duel, time:'4 min read',
    contents:'Get the complete novella and Kelly’s recovered account in one PDF. It also includes both free stories, Ben’s Story and Nested Dolls.',
    pdf:'/Full%201821.pdf',
  },
};
