/* The model: every control once. A card is a small named set of controls (at most about seven).
   a = section in way 1, b = setting in way 2, c = part in way 3. Basic controls are named in `simple`.
   Kinds: r slider, c choice of one, m any mix, s switch, b button, t text, g steps, xy pad. f = how often: 3 all the time, 2 now and then, 1 rarely.
   n:1 = not in the app today. */
const R=(l,v,o={})=>({k:'r',l,v,min:0,max:100,u:'',f:2,...o}),C=(l,opts,v=0,o={})=>({k:'c',l,opts,v:opts[v],f:2,...o}),M=(l,opts,on=[],o={})=>({k:'m',l,opts,v:on,f:2,...o}),
 S=(l,v=false,o={})=>({k:'s',l,v,f:2,...o}),B=(l,o={})=>({k:'b',l,f:2,...o}),T=(l,v,o={})=>({k:'t',l,v,f:2,...o}),G=(l,v,o={})=>({k:'g',l,v,f:2,...o}),XY=(l,x,y,o={})=>({k:'xy',l,v:[50,50],x,y,f:2,...o});
const card=(name,a,b,c,list)=>({name,a,b,c,list});
const NOTE=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],rare={f:1};

/* ---------- rdr ---------- */
const rdr={id:'rdr',does:'plays by itself',main:{on:'Stop',off:'Play'},second:'Dice',keep:'Keep',views:['Rings','Pad','Bloom'],
 settings:[['Speed',['Speed/Speed','Speed/Note length']],['Notes',['Pattern/Rings','Pattern/Max dots','Pattern/Spread'],{Pad:['Range/Centre','Range/Octaves'],Bloom:['Stages/Bloom progression','Stages/Step']},{Bloom:'Bloom'}],['Chords',['Key/Root','Key/Scale','Chords/Progression'],{Bloom:['Bloom/Stage length','Bloom/Bloom glide']},{Bloom:'Glide'}],['Sound',['Levels/Pad level','Levels/Bass note','Tone/Tone']],['Space',['Space/Echo','Space/Reverb']],['Drum',['Thump/Drum level','Thump/Punch']]],
 sections:['Melody','Harmony','Bloom','Sound','FX','Drum'],parts:{Rings:[['Rings',22,20],['Chords',78,20],['Drum',50,50],['Sound',22,82],['Space',78,82]],Pad:[['Notes',24,22],['Chords',76,22],['Sound',24,78],['Space',76,78],['Drum',50,50]],Bloom:[['Bloom',50,24],['Sound',24,82],['Space',78,82],['Drum',78,50]]},
 cards:[
 card('Pattern','Melody','Notes','Rings',[R('Rings',5,{min:2,max:12,f:3}),R('Max dots',2,{min:1,max:4}),R('Spread',40),R('Grid',16,{min:0,max:16}),R('Drift',0,{min:-100,max:100}),R('Probability',100,{u:'%'})]),
 card('Range','Melody','Notes','Rings Notes',[R('Centre',66,{min:42,max:90}),R('Octaves',2,{min:1,max:5}),R('Gap',0)]),
 card('Key','Harmony','Chords','Chords',[C('Root',NOTE,9,{f:2}),C('Scale',['Minor pent','Major pent','Dorian','Lydian','Minor','Major'],4)]),
 card('Chords','Harmony','Chords','Chords',[C('Progression',['i VI III VII','i iv','i VII VI VII','i only'],0),R('Chord length',4,{min:1,max:8,u:' laps'}),R('Glide',2,{min:0,max:8,u:' laps'})]),
 card('Chord range','Harmony','Chords','Chords',[R('Chord centre',57,{min:36,max:78}),R('Chord octaves',3,{min:1,max:5}),R('Chord gap',0)]),
 card('Stages','Bloom','Notes@Bloom','Bloom',[C('Bloom progression',['Line cliché','Modal bloom','Top-note pedal','Planing','ii-V-I','Cluster'],0),C('Step',['Down','Up'],1),M('Stage',['Copy','Add','Delete'],[],{act:1}),R('Fine',0,{min:-50,max:50,u:' cents',f:1})]),
 card('Bloom','Bloom','Chords@Bloom','Bloom',[R('Stage length',2,{min:1,max:8,u:' laps'}),R('Bloom glide',2,{min:0,max:8,u:' laps'}),R('Stagger',30,{u:'%'}),C('Order',['Together','Low to high','High to low','Largest leap first','Largest leap last','Random'],0)]),
 card('Voices','Bloom','Notes@Bloom','Bloom',[S('Unison start'),S('Rings over it')]),
 card('Levels','Sound','Sound','Sound',[R('Pad level',50,{u:'%'}),R('Bass note',60,{u:'%'})]),
 card('Speed','Sound','Speed','Sound',[R('Speed',15,{min:3,max:60,f:3,show:v=>String(v/2),hint:'Laps a minute'}),R('Note length',25,{min:2,max:60})]),
 card('Tone','FX','Sound','Sound',[R('Tone',100),R('Tone sweep',0),R('Drive',0),S('Saw on the chords')]),
 card('Movement','FX','Sound','Sound',[R('Chorus',0),R('Phaser',0),R('Tape wobble',0)]),
 card('Space','FX','Space','Space',[R('Echo',0),R('Reverb',50)]),
 card('Noise','FX','Space','Space',[R('Noise',0),R('Noise colour',20),R('Waves',0),R('Wave length',10,{min:3,max:24,u:' s'})]),
 card('Thump','Drum','Drum','Drum',[R('Drum level',0),R('Punch',40),R('Length',30),R('Duck',0)]),
 card('Hits','Drum','Drum','Drum',[R('Hits',4,{min:1,max:32}),R('Random',0,{u:'%'}),C('Drum tempo',['Synced','Free'],0),R('Tempo',90,{min:40,max:160,u:' bpm'})]),
 card('Drum effects','Drum','Drum','Drum',[C('Effects',['Song','Own'],0),R('Drum drive',0),R('Drum tone',50),R('Drum reverb',0)])],
 direct:[['Eight trigger points','Tap the squares on the rim'],['Play the pad','Fingers on the pad'],['Stage and voice','Tap a stage or a line in Bloom']],
 setup:[card('This app','','','',[B('Reset: start again',{f:2}),M('My chords',['Mine 1'],['Mine 1'],{f:1})])],
 out:{file:'The sound',opts:[C('Length',['30 s','1 min','5 min'],0,{n:1})],to:['video'],gives:'A sound'}};

/* ---------- grv ---------- */
const FXN=['Chorus','Phaser','Flanger','Fuzz','Crush','Tremolo','Pan','Gate','Ring','Vowel','Shifter','Echo'];
const inst=(N,own)=>{const p=s=>N+' '+s,w=(s,l)=>card(p(s),N,'Parts',N,l.map(x=>({...x,id:x.l})));return [
 ...own.map(([s,l])=>w(s,l)),
 ...(N==='Drums'?[]:[w('Mod',[C('Wave',['Saw','Square','Tri','Sine','FM','Noise'],0),R('FM ratio',2,{min:1,max:8,f:1}),R('FM depth',20,rare),R('LFO rate',30,rare),R('LFO',10,rare),R('Drift',10,rare),R('Drift time',8,{min:1,max:60,u:' s',f:1})])]),
 w('Effects',[C('Slot',['1','2'],0,{half:1}),S('Slot on',true,{half:1}),C('Effect',FXN,N==='Drums'?4:0),R('Amount',45,rare),R('Effect rate',35,rare),R('Effect mix',60,rare)]),
 w('Filter',[R('Cutoff',80),R('Resonance',10),R('Delay',0),R('Reverb',10)])]};
const layer=N=>inst(N,[['Notes',[S('On',true,{f:3}),C('Mode',['Lead','Arp','Pad','Drone'],N==='Layer 1'?0:2),M('New notes',['New idea','Back'],[],{act:1}),C('Lead style',['Hook','Phrase','Roll','Drift','Pulse'],0),R('Busy',40),R('Evolve',30),R('Level',70)]],
 ['Lead',[R('Lock',50,rare),R('Shape',2,{min:0,max:5,f:1}),R('Range',50,rare),R('Register',50,rare),R('Tension',20,rare),R('Note length',50,rare),R('Phrase',2,{min:1,max:8,f:1})]],
 ['Feel',[R('Variation',40,rare),R('Repeats',30,rare),R('Slide',0,rare),R('Accent',40,rare),R('Pulse hits',5,{min:1,max:16,f:1}),R('Rotate',0,{min:0,max:15,f:1}),R('Pulse length',16,{min:2,max:16,f:1})]],
 ['Arp',[C('Direction',['Up','Down','Up-down','Random'],0),C('Rate',['1/16','1/8','1/4'],1),C('Octaves',['1','2','3'],0),R('Gate',60)]],['Pad',[R('Voicing',50)]],['Drone',[C('Drone',['Root','Root + fifth'],0)]],
 ['Sound',[R('Bright',50),R('Space',30),R('Attack',5,rare),R('Decay',30,rare),R('Sustain',70,rare),R('Release',30,rare),R('Drive',0,rare)]]]);
const grv={id:'grv',does:'makes a beat',main:{on:'Stop',off:'Play'},second:'Drop',keep:'Record',views:['Jam','Song','Harmony'],
 settings:[['Vibe',['Vibe/Vibe','Vibe/Next vibe','Morph/Morph']],['Tempo',['Tempo/Tempo','Tempo/Swing']],['Section',['Section/Section']],['Parts',null],['Chords',['Library/Feel','Library/Progression','Library/Key step']],['Mix',['Master/Tone','Master/Pump','Master/Grit','Punch/Punch pads']]],
 sel:{setting:'Parts',names:['Drums','Bass','Synth','Layer 1','Layer 2'],simple:{Drums:['Beat/On','Beat/Beat','Beat/Hats','Beat/Level'],Bass:['Rhythm/On','Rhythm/Rhythm','Rhythm/Bright','Rhythm/Weight','Rhythm/Level'],Synth:['Rhythm/On','Rhythm/Sound','Rhythm/Bright','Rhythm/Space','Rhythm/Level'],'Layer 1':['Notes/On','Notes/Mode','Notes/New notes','Notes/Busy','Notes/Level'],'Layer 2':['Notes/On','Notes/Mode','Notes/New notes','Notes/Busy','Notes/Level']}},
 sections:['Drums','Bass','Synth','Layer 1','Layer 2','Chords','Song','Mix'],
 parts:{Jam:[['Chords',50,5],['Song',72,5],['Drums',13,16],['Bass',13,34],['Synth',13,51],['Layer 1',13,68],['Layer 2',13,85],['Mix',88,5]],Song:[['Chords',50,5],['Song',72,5],['Drums',11,16],['Bass',11,34],['Synth',11,51],['Layer 1',11,68],['Layer 2',11,85],['Mix',88,5]],Harmony:[['Chords',22,12],['Song',50,12],['Mix',78,12]]},
 cards:[
 ...inst('Drums',[['Beat',[S('On',true,{f:3}),C('Beat',['Four floor','Thump','Signature','Shuffle','Techno','Dub','More'],0,{f:3}),C('Sound',['Punchy','Soft','Deep','Crunchy','More'],0),R('Punch',50),R('Hats',60),R('Level',90)]],
  ['Steps',[C('Voice',['Kick','Clap','Hat','Open','Perc','Shaker'],0),C('View',['8 steps','1 to 8','9 to 16'],0),G('Steps',[1,0,1,0,1,0,1,0]),B('Reset beat')]],
  ['Kick',[R('Kick',80),R('Kick length',45),R('Tune',50),R('Kick drive',20),R('Click',30),S('Root',false),XY('Kick pad','Length','Punch')]],
  ['Hats',[R('Clap',60),R('Clap decay',40),R('Hat',60),R('Hat decay',20),R('Open',40),R('Open decay',50)]],
  ['Kit',[R('Perc',30),R('Perc decay',30),R('Perc pitch',50),R('Shaker',20),R('Shaker decay',20)]]]),
 ...inst('Bass',[['Rhythm',[S('On',true,{f:3}),C('Rhythm',['Offbeat','Rolling','Long notes','Dub','More'],0),R('Bright',50),R('Weight',60),R('Punch',50),R('Level',80)]],['Sound',[C('Sound',['Round','Rubber','Growl','More'],0),R('Env amount',40,rare),R('Attack',2,rare),R('Decay',40,rare),R('Drive',10,rare),R('Sub',50,rare),R('Glide',0,rare)]]]),
 ...inst('Synth',[['Rhythm',[S('On',true,{f:3}),C('Rhythm',['Pluck 8ths','Push','Gate','Skank','More'],0),C('Sound',['Warm stab','Dub chord','Pluck','Soft keys','More'],0),R('Bright',50),R('Space',40),R('Level',70)]],['Sound',[R('Punch',50),R('Detune',20,rare),R('Attack',2,rare),R('Decay',40,rare),R('Release',40,rare),R('Filter env',30,rare),R('Drive',0,rare)]]]),
 ...layer('Layer 1'),...layer('Layer 2'),
 card('Vibe','Song','Vibe','Song',[C('Vibe',['Deep house','Dub techno','Lo-fi','Ambient','Drone','25 in all'],0,{f:3}),M('Next vibe',['Dice','Previous','Next'],[],{act:1,f:3})]),
 card('Tempo','Song','Tempo','Song',[R('Tempo',124,{min:60,max:180,u:' bpm',f:3}),R('Swing',20)]),
 card('Section','Song','Section','Song',[C('Section',['A Intro','B Groove','C Break','D Outro'],1,{f:3}),M('This section',['Rename','Copy','Add','Delete'],[],{act:1}),S('Edit without playing',false,rare)]),
 card('Library','Chords','Chords','Chords',[C('Feel',['Bright','Warm','Dreamy','Dark','Tense','Uplifting'],1),C('Progression',['Back porch','Late lounge','Coffee steam','Corner shop','More'],0),C('Key step',['Lower','Higher'],1)]),
 card('Steps','Chords','Chords','Chords',[M('Add chord',['i','ii°','III','iv','v','VI','VII'],[],{act:1}),C('Selected',['VI','VII','i','III'],0),M('Change it',['Left','Right','Length','Remove'],[],{act:1})]),
 card('Key','Chords','Chords','Chords',[C('Mood',['Minor','Dorian','Phrygian','Lydian','Major'],0),C('Key',NOTE,9)]),
 card('Harmony pad','Chords','Chords','Chords',[C('Colour',['Warm','Deep','Bright'],0),M('Follow the pad',['Lead','Arp','Synth','Pad'],['Lead','Arp','Synth','Pad']),S('Latch')]),
 card('Master','Mix','Mix','Mix',[R('Tone',50),R('Pump',30),R('Grit',10)]),
 card('Punch','Mix','Mix','Mix',[M('Punch pads',['Cut','Filter','Stutter','Echo','Wash','Riser'],[],{act:1,f:3})]),
 card('Levels','Mix','Mix','Mix',['Drums','Bass','Synth','Layer 1','Layer 2'].map(n=>R(n+' level',75))),
 card('Room','Mix','Mix','Mix',[R('Tail',40),R('Air',10),S('Lo-fi')]),
 card('Drop','Mix','Mix','Mix',[C('Build',['4','8','16'],1),C('Cliffhanger',['Gap','Hold','None'],0),C('Wind-down',['4','8'],0),R('Drop width',50)]),
 card('Morph','Mix','Vibe','Song',[S('Morph',false,{f:3}),M('Morph moves',['Sound','Leads','Voicing','Drop-outs','Sections'],['Sound','Leads']),R('Morph speed',40),R('Morph depth',40)])],
 direct:[['A lane on or off','Tap the lane in Jam'],['A part on or off in a section','Tap a square in Song'],['Play the harmony pad','Finger on the pad in Harmony']],
 setup:[card('This app','','','',[M('Songs',['New jam','Open','Rename','Delete'],[],{act:1}),C('Audio',['Fast','Balanced','Safe'],1,rare),C('Motion',['Moving','Still'],0,rare)])],
 out:{file:'The last take, MP3',opts:[],to:['video'],gives:'A beat'}};

/* ---------- rstr ---------- */
const PALS=['1','2','3','4','5','6','7'];
const txt=(n,v)=>T(n,v);
const rstr={id:'rstr',does:'makes a poster',main:{on:'Shuffle',off:'Shuffle'},second:'Lock',keep:'Keep',views:['Poster','Kept'],
 settings:[['Format',['Format/Format']],['Mood',['Mood/Mood','Mood/Energy']],['Words',['Words/Headline','Words/Subhead','Words/Data','Words/Caption']],['Photo',['Photo/Photo','Treatment/Treatment']],['Colour',['Palette/Palette','Palette/Ground','Palette/New palettes']],['Look',['Finish/Finish','Finish/Energy of finish','Finish/New part']]],
 sections:['Style','Layout','Graphic','Type','Colour','Text','Photo'],parts:{Poster:[['Text',12,76],['Graphic',88,34],['Photo',12,34],['Layout',50,6],['Paper',88,76]],Kept:[]},
 cards:[
 card('Format','Layout','Format','Layout',[C('Format',['1:1','3:4','9:16','A'],1,{f:3})]),
 card('Mood','Style','Mood','Layout',[C('Mood',['Clean','Geometric','Text only','Quirky','Raw','Dreamy'],0,{f:3}),C('Energy',['Soft','Bold','Wild'],1,{f:3})]),
 card('Style','Style','Mood','Layout',[C('Style',['Auto','Swiss','Brutalist','Postmodern','Vaporwave','Tiles','Bauhaus'],0),C('Dialect',['Auto','Zurich','Basel','Programme','Now'],0),R('Graphic tiles',4,{min:0,max:9,f:1}),R('Photo tiles',1,{min:0,max:4,f:1}),R('Colour tiles',4,{min:0,max:9,f:1})]),
 card('Finish','Style','Look','Paper',[C('Finish',['None','Grain','Grunge','VHS','Glitch'],0),C('Energy of finish',['Off','Full'],1),R('Strength',60),M('New part',['Layout','Graphic','Type'],[],{act:1}),M('Marks',['Grid','Slashes','Brackets','Ruler','Cross','Barcode','Status','Label','Dots'],[],rare)]),
 card('Layout','Layout','Format','Layout',[C('Layout',PALS,3),C('Title size',['Auto','Small','Normal','Over'],0),C('Turn',['None','Tilt','Quarter'],0),C('Columns',['Auto','2','3','4','6'],0),R('Margin',40),R('Graphic share',50)]),
 card('Edges','Layout','Format','Layout',[C('Crop',['Auto','None','Title'],0,rare),R('Crop by',20,rare),C('Axis',['Auto','Left','Centre'],0,rare),C('Setting',['Across','Upright'],0,rare),R('Horizon',50,rare),R('Bar',30,rare)]),
 card('Graphic','Graphic','Look','Graphic',[C('First',['Auto','Rules','Gradgrid','Disc','Moire','Topo','Arcs','More'],0),C('Second',['Auto','None','Dots','Lines','Rings'],0),C('Cut in',['Auto','0','1','2'],0,rare),C('Cut as',['Auto','Disc','Box'],0,rare),C('Pattern',['1','2','3','4','5'],0,rare)]),
 card('Tune','Graphic','Look','Graphic',[C('Tune which',['First','Second'],0),R('Count',19,{min:2,max:40}),R('Size',50),R('Line weight',40),R('Angle',30),R('Centre x',50,rare),R('Centre y',50,rare)]),
 card('Elements','Graphic','Look','Graphic',[M('Shuffle may use',['Lines','Dots','Topo','Circles','Shapes','Signs','More'],['Lines','Dots','Topo','Circles','Shapes','Signs','More']),C('Extras',['Auto','None'],0,rare),C('Sky',['Auto','Sun','Grid'],0,rare)]),
 card('Type','Type','Words','Text',[C('Pairing',['Even','Slab','Narrow','Wide','Book'],0),C('Weight',['Auto','Light','Bold','Black'],0),R('Size cap',100,{u:'%'}),R('Letter spacing',50,{was:'Tracking'}),C('Case',['As typed','Upper','Lower'],0)]),
 card('Type details','Type','Words','Text',[C('Fill',['Auto','Solid','Outline','Split'],0,rare),C('Underline',['Auto','On','Off'],0,rare),S('Paper edge',false,rare),M('My fonts',['Add font'],[],{act:1})]),
 card('Palette','Colour','Colour','Paper',[C('Palette',PALS,3,{f:3}),C('Ground',['Light','Dark'],0),B('New palettes'),S('Any style'),C('Shelf',['All','Wada','Riso','Pastel'],0,rare)]),
 card('Colours','Colour','Colour','Paper',[C('Ground colour',['Paper','White','Black','Pick'],0),C('Ink colour',['Ink','Black','White','Pick'],0),C('Accent colour',['Accent','Second','Third','Pick'],0),B('Reset colours')]),
 card('Words','Text','Words','Text',[txt('Headline','Signal and noise'),txt('Subhead','A modular identity system'),txt('Data','Where: Lisboa'),txt('Caption','Edition 01')]),
 card('Layers','Text','Words','Text',[C('Layer',['Headline','Subhead','Data','Caption'],0),C('Rank',['Headline','Subhead','Body','Label','Caption','Data'],0),C('Place',['Auto','Top','Low','Under','Over'],0),M('This layer',['Up','Down','Hide','Remove','Add'],[],{act:1})]),
 card('Photo','Photo','Photo','Photo',[M('Photo',['Add photo','Remove','New crop'],[],{act:1}),C('Role',['Ground','In box','Disc','Column','Band'],0),R('Scale',100,{min:100,max:250,u:'%'}),R('Across',50),R('Down',50),S('Focus point',false,rare)]),
 card('Treatment','Photo','Photo','Photo',[C('Treatment',['Auto','Colour','Mono','Duotone','Halftone','Threshold','Posterise','Dither'],0),C('Two colours',['Ink + ground','Ink + accent'],0,rare),R('Contrast',50,rare),R('Screen',30,rare),R('Screen angle',45,{min:0,max:90,f:1}),R('Level',50,rare)]),
 card('Logo','Photo','Photo','Photo',[M('Logo',['Add logo','Replace','Remove'],[],{act:1,f:1}),C('Logo colour',['Original','One colour','By colour'],0,rare),C('Drawn as',['Ink','Accent','White','Black'],0,rare),C('Logo place',['Auto','Corner','Footer'],0,rare),C('Logo size',['S','M','L'],1,rare)])],
 lock:card('Lock','','','',[M('Shuffle keeps',['Layout','Colour','Graphic','Type'],[],{f:3})]),
 direct:[['Full-size preview','The Full button on the poster']],
 setup:[card('This app','','','',[M('Kept posters',['Open','Delete'],[],{act:1}),B('Copy the seed',rare)])],
 out:{file:'A picture',opts:[M('Formats, one or more',['1:1','3:4','9:16','A'],['3:4']),C('Size',['1x','2x','3x','Print'],0),C('Bleed',['Off','3 mm'],0,rare),C('File',['JPEG','PNG','WebP'],0)],to:['video'],gives:'A poster'}};

/* ---------- esc ---------- */
const esc={id:'esc',does:'calms you',main:{on:'Stop',off:'Play'},second:'See',keep:null,views:['Listen','Play','Breathe'],
 settings:[['Mood',['Mood/Mood'],{Breathe:['Breath/Breath']},{Breathe:'Breath'}],['Sounds',['Sounds/Sounds, any mix','Sounds/Background']],['Timer',['Timer/Stop after']],['Colour',['Colour/Colour']],['Scene',['Scene/Scene']]],
 sections:['Melody','Sounds','Look','Touch','Timer'],parts:{Listen:[['Melody',50,50],['Sounds',22,14],['Look',78,86],['Touch',22,86],['Timer',78,14]],Play:[['Melody',50,50],['Sounds',22,14],['Look',78,86],['Touch',22,86],['Timer',78,14]],Breathe:[['Melody',50,50],['Sounds',22,14],['Look',78,86],['Touch',22,86],['Timer',78,14]]},
 cards:[
 card('Mood','Melody','Mood','Melody',[C('Mood',['Calm','Relax','Happy','Energy','Mystic','Sleep'],0,{f:3}),R('Pace of change',30),B('Next pattern')]),
 card('Breath','Melody','Mood','Melody',[C('Breath',['Panic, 5 min','Calm down, 5 min','Unwind, 5 min','Sleep, 10 min'],0,{f:3})]),
 card('Sounds','Sounds','Sounds','Sounds',[M('Sounds, any mix',['Rain','Leaves','Birds','River','Waves','Brown'],['River'],{f:3}),R('Background',40)]),
 card('Colour','Look','Colour','Look',[C('Colour',['Mood','Lagoon','Sunset','Reef','Aurora','Dusk','Deep sea','Forest','Sand','Night'],0)]),
 card('Scene','Look','Scene','Look',[C('Scene',['Mood','Tide','Rings','Light','Wind','Ink','Drift'],0),C('Motion',['Normal','Low'],0,rare),C('Auto-hide in See',['On, 5 s','Off'],0,rare)]),
 card('Touch','Touch','Mood','Touch',[C('Pad',['Tap','Slide'],0),C('Haptics',['Off','Light','Full'],1,rare)]),
 card('Timer','Timer','Timer','Timer',[C('Stop after',['Off','10 min','20 min','30 min','60 min'],0),C('Play starts',['Sound','+ Breathe','+ See'],0,rare)])],
 direct:[['Play the pan','Tap the nine fields'],['Stop and Again in Breathe','Tap the ring']],
 setup:[],out:{file:'The sound',opts:[C('Length',['30 s','1 min','5 min'],0,{n:1})],to:['video'],gives:'A sound'}};

/* ---------- fnt ---------- */
const BOX=['Closed tops','A slash through','Raised on a line','Notched stem','Feet','Bars, no stem','Dot inside','Arches','One cut','Filled','Mix in one word'];
const fnt={id:'fnt',does:'makes a font',main:{on:'Shuffle',off:'Shuffle'},second:'Your text',keep:'Keep',views:['Word','Page','Letters'],
 settings:[['Weight',['Strokes/Weight']],['Width',['Strokes/Width']],['Contrast',['Strokes/Contrast']],['Serifs',['Serifs/Serifs']],['Shape',['Curves/Shape','Curves/Smooth to square','Curves/Corners']],['Spacing',['Spacing/Spacing','Spacing/Old print']]],
 sections:['Strokes','Serifs','Curves','Heights','Spacing','Letters'],parts:{Word:[['Stroke',18,34],['Serif',18,72],['Curve',82,34],['Heights',18,10],['Spacing',50,92],['Letters',82,10]],Page:[['Stroke',18,34],['Serif',18,72],['Curve',82,34],['Heights',18,10],['Spacing',50,92],['Letters',82,10]],Letters:[['Stroke',18,34],['Serif',18,72],['Curve',82,34],['Heights',18,10],['Spacing',50,92],['Letters',82,10]]},
 cards:[
 card('Strokes','Strokes','Weight','Stroke',[R('Weight',46,{f:3}),R('Width',46,{f:3}),R('Contrast',20,{f:3})]),
 card('Joins','Strokes','Contrast','Stroke',[R('Ink traps',0),R('Sharp points',0)]),
 card('Serifs','Serifs','Serifs','Serif',[R('Serifs',0,{f:3}),R('Serif thickness',50),R('Serif curve',80)]),
 card('Curves','Curves','Shape','Curve',[R('Shape',62,{f:3}),R('Smooth to square',0),R('Corners',0),R('Aperture',50),R('End cut',50)]),
 card('Heights','Heights','Shape','Heights',[R('Small letters',50,{was:'X-height'}),R('Ascenders',50),R('Descenders',50),R('Capitals',50,{was:'Capital height'}),R('Capital widths',50)]),
 card('Spacing','Spacing','Spacing','Spacing',[R('Spacing',50),R('Old print',0)]),
 card('a and g','Letters','Shape','Letters',[C('Letter a',['Two storeys','One storey'],0),C('Letter g',['One storey','Two storeys'],0)]),
 card('Decorative','Letters','Shape','Letters',[M('Change capitals',BOX,[]),B('Set serifs to 0',rare)]),
 card('One letter','Letters','Shape','Letters',[M('Letter by letter',[...'ABCDEFHIJKMNOPQRSTUVWXY0abdhmnopqru'],[],{small:1,f:1}),B('All plain',rare)])],
 direct:[['Your text','The button at the bottom']],
 setup:[card('This app','','','',[C('Start from',['1','2','3','4','5','6'],0,rare),M('Which letters are wrong?',[...'aefginosvR'],[],{small:1,f:1}),B('Copy your result',rare),B('Delete my setting',rare)])],
 out:{file:'A font file, TTF',opts:[],to:['rstr','video'],gives:'A font'}};

/* ---------- video: new, all of it a draft ---------- */
const n=o=>({...o,n:1});
const video={id:'video',does:'moves a picture',isNew:1,main:{on:'Stop',off:'Play'},second:'Shuffle',keep:'Keep',views:['Frame','Layers','Time'],
 settings:[['Picture',['Picture/Picture','Picture/Title','Picture/Font']],['Motion',['Motion/Motion','Motion/Amount']],['Sound',['Sound/Sound']],['Follow',['Follow/Follow','Follow/How much']],['Time',['Length/Length']],['Format',['Format/Format']]],
 sections:['Picture','Motion','Follow','Time','Look'],parts:{Frame:[['Title',14,70],['Graphic',86,30],['Paper',14,30],['Sound',50,93]],Layers:[['Title',14,70],['Graphic',86,30],['Paper',14,30],['Sound',50,93]],Time:[['Title',86,58],['Graphic',86,39],['Paper',86,20],['Sound',86,77]]},
 cards:[
 card('Picture','Picture','Picture','Paper',[C('Picture',['From rstr','Photo','Plain'],0,{f:3}),T('Title','Signal and noise'),C('Font',['From fnt','Of the poster'],1)]),
 card('Sound','Follow','Sound','Sound',[C('Sound',['None','From rdr','From grv','From esc','File'],2,{f:3})]),
 card('Motion','Motion','Motion','Title Graphic',[C('Motion',['Drift','Pulse','Turn','Wave','Cut','Write on'],1,{f:3}),R('Amount',50,{f:3}),R('Pace',50)]),
 card('One layer','Motion','Motion','Title Graphic',[C('Which layer',['Title','Small text','Graphic','Paper'],0),C('Its motion',['Same','Still','Drift','Pulse','Turn','Wave','Cut'],0),R('Its amount',50)]),
 card('Start','Time','Time','Title Graphic',[C('Layer',['Title','Graphic','Paper'],0),R('Start later',0,{u:' beats',max:16})]),
 card('Follow','Follow','Follow','Sound',[C('Follow',['Beat','Kick','Bass','Chords','Loudness','Nothing'],0,{f:3}),R('How much',60),R('Smooth',30),R('Shift',0,{min:-200,max:200,u:' ms',f:1})]),
 card('Length','Time','Time','Paper',[C('Length',['5 s','10 s','15 s','30 s'],1)]),
 card('Format','Time','Format','Paper',[C('Format',['1:1','3:4','9:16'],2)]),
 card('Cuts','Time','Time','Paper',[S('Perfect loop',true),C('New picture every',['Never','1 bar','2 bars','4 bars'],0),R('Start at',0,{u:' s',max:30}),C('End',['Hold','Fade','Cut'],0)]),
 card('Camera','Look','Format','Paper',[R('Zoom',0),R('Camera drift',0),R('Trails',0)]),
 card('Finish','Look','Picture','Paper',[R('Grain',0),S('Colours change with chords')])].map(c=>({...c,list:c.list.map(n)})),
 direct:[['Start and end of a layer','Pull a bar in Time']],
 setup:[card('This app','','','',[M('Kept videos',['Open','Delete'],[],{act:1,n:1})])],
 out:{file:'A video, MP4',opts:[n(C('Size',['720','1080'],1)),n(C('Frames',['30','60'],0,rare)),n(S('With sound',true))],to:[],gives:'A video'}};

for(const c of esc.cards)if(c.name==='Timer')c.alias='What Play starts';
const MODE={Lead:'Lead',Feel:'Lead',Arp:'Arp',Pad:'Pad',Drone:'Drone'};
for(const c of grv.cards){const m=/^(Layer \d) (Lead|Feel|Arp|Pad|Drone)$/.exec(c.name);if(m)c.when=[m[1]+' Notes/Mode',MODE[m[2]]];}
/* what stands on the huge strip in simple mode: [word there, control] */
const STRIP={rdr:[['Rings','Pattern/Rings'],['Spread','Pattern/Spread'],['Speed','Speed/Speed'],['Chords','Chords/Progression'],['Key','Key/Root'],['Scale','Key/Scale'],['Space','Space/Reverb'],['Tone','Tone/Tone'],['Chords','Stages/Bloom progression'],['Stage','Bloom/Stage length'],['Stagger','Bloom/Stagger']],grv:[['Vibe','Vibe/Vibe'],['Tempo','Tempo/Tempo'],['Section','Section/Section'],['Feel','Library/Feel'],['Tone','Master/Tone'],['Pump','Master/Pump'],['Grit','Master/Grit']],rstr:[['Format','Format/Format'],['Mood','Mood/Mood'],['Colour','Palette/Palette'],['Layout','Layout/Layout'],['Type','Type/Pairing'],['Energy','Mood/Energy'],['Look','Finish/Finish'],['tap the poster','Words/Headline'],['tap the poster','Words/Subhead'],['Lock','Lock/Shuffle keeps']],esc:[['Mood','Mood/Mood'],['Breath','Breath/Breath'],['Sounds','Sounds/Sounds, any mix'],['Volume','Sounds/Background'],['Timer','Timer/Stop after'],['Colour','Colour/Colour'],['Scene','Scene/Scene']],fnt:[['Weight','Strokes/Weight'],['Width','Strokes/Width'],['Contrast','Strokes/Contrast'],['Serifs','Serifs/Serifs'],['Shape','Curves/Shape'],['Square','Curves/Smooth to square'],['Corners','Curves/Corners'],['Spacing','Spacing/Spacing']],video:[['Motion','Motion/Motion'],['Amount','Motion/Amount'],['Follow','Follow/Follow'],['Sound','Sound/Sound'],['Length','Length/Length'],['Format','Format/Format'],['tap the title','Picture/Title']]};
const APPS={rdr,grv,rstr,esc,fnt,video};
for(const a of Object.values(APPS)){a.by={};
 for(const c of [...a.cards,...a.setup,...(a.lock?[a.lock]:[]),card('Export','','','',a.out.opts)]){c.app=a.id;for(const x of c.list){x.id=c.name+'/'+x.l;x.card=c;if(a.by[x.id])throw Error('twice '+x.id);a.by[x.id]=x;}}
 a.basic=new Set((STRIP[a.id]||[]).map(q=>q[1]));const add=(ids,nm)=>ids&&ids.forEach(i=>{const id=nm?nm+' '+i:i;if(!a.by[id])throw Error(a.id+' no '+id);});
 for(const [,ids,per] of a.settings){add(ids);if(per)Object.values(per).forEach(l=>add(l));}
 if(a.sel)for(const [nm,l] of Object.entries(a.sel.simple))add(l,nm);
 const secs=new Set(a.sections),sets=new Set(a.settings.map(s=>s[0])),parts=new Set(Object.values(a.parts).flat().map(p=>p[0]));
 for(const c of a.cards){if(!secs.has(c.a))throw Error(a.id+' a '+c.name);if(!sets.has(c.b.split('@')[0]))throw Error(a.id+' b '+c.name);if(![...parts].some(p=>inPart(c,p)))throw Error(a.id+' c '+c.name);}}
function inPart(c,p){return (' '+c.c+' ').includes(' '+p+' ');}
if(typeof module!=='undefined')module.exports={APPS,inPart,STRIP};
