import { demoRecipeImages } from './recipe-images';
export type Recipe = { id: string; title: string; type: string; time: number; kcal: number | null; protein: number | null; match: number; image: string | null; tags: string[]; servings: number; ingredients: [string, number | null, string, boolean][]; description: string; steps?: string[];
  /** Per serving, from the database; null when not recorded. */
  carbs?: number | null; fat?: number | null; fiber?: number | null;
  /** Allergen names of the recipe's ingredients. */
  allergens?: string[];
  /** What all users said: swipe likes/dislikes and anonymous text reviews. No account data. */
  feedback?: { likes: number; dislikes: number; reviews: string[] } };
/** qty 0 means used up; expires is 'YYYY-MM-DD' or null. */
export type PantryItem = { id: number; name: string; qty: number | null; unit: string; category: string; expires: string | null; note: string };
export type ShoppingItem = { id: number; name: string; qty: string; source: string; bought: boolean };
export type Route = 'home' | 'discover' | 'pantry' | 'favorites' | 'shopping' | 'profile' | 'account' | 'privacy';
export const recipes: Recipe[] = [
  {id:'shakshuka',title:'Shakshuka fetával',type:'Egytál · húsmentes',time:30,kcal:430,protein:22,match:86,image:demoRecipeImages.shakshuka,tags:['quick','vegetarian'],servings:2,ingredients:[['Tojás',4,'db',true],['Paradicsom',500,'g',true],['Kaliforniai paprika',1,'db',true],['Feta',80,'g',false],['Koriander',1,'csokor',false]],description:'Fűszeres paradicsomos-paprikás ragu buggyantott tojásokkal, morzsolt fetával és friss korianderrel.'},
  {id:'salmon',title:'Miso-mázas lazac gyömbéres pak choi-jal',type:'Halas étel · magas fehérje',time:25,kcal:480,protein:36,match:72,image:demoRecipeImages.salmon,tags:['quick','high-protein'],servings:2,ingredients:[['Lazacfilé',300,'g',false],['Miso paszta',40,'g',false],['Pak choi',2,'db',false],['Gyömbér',20,'g',true],['Szezámmag',10,'g',true]],description:'Karamellizált, miso-mázas lazacfilé gyömbéres párolt pak choi-jal és pirított szezámmal.'},
  {id:'pasta',title:'Szarvasgombás tagliatelle',type:'Tésztaétel · ünnepi',time:20,kcal:620,protein:22,match:91,image:demoRecipeImages.pasta,tags:['quick','vegetarian'],servings:2,ingredients:[['Friss tagliatelle',250,'g',false],['Vaj',60,'g',true],['Parmezán',60,'g',true],['Fekete szarvasgomba',15,'g',false]],description:'Friss tagliatelle vajas-parmezános mártásban, rágyalult fekete szarvasgomba-forgácsokkal.'},
  {id:'chickpea',title:'Tabbouleh mentával és citrommal',type:'Saláta · növényi',time:25,kcal:220,protein:6,match:78,image:demoRecipeImages.chickpea,tags:['quick','vegetarian'],servings:4,ingredients:[['Bulgur',120,'g',false],['Petrezselyem',2,'csokor',true],['Menta',1,'csokor',false],['Paradicsom',2,'db',true],['Citrom',1,'db',true]],description:'Libanoni petrezselymes-mentás bulgursaláta paradicsommal, uborkával és citrommal.'},
  {id:'chicken',title:'Coq au vin',type:'Főétel · lassú főzés',time:120,kcal:560,protein:42,match:67,image:demoRecipeImages.chicken,tags:['high-protein'],servings:4,ingredients:[['Csirkecomb',800,'g',false],['Vörösbor',500,'ml',false],['Füstölt szalonna',120,'g',false],['Csiperke',250,'g',false],['Kakukkfű',1,'csokor',false]],description:'Vörösborban lassan párolt csirkecomb füstölt szalonnával, gombával, salottával és kakukkfűvel.'},
  {id:'soup',title:'Sült sütőtök-krémleves zsályával',type:'Leves · húsmentes',time:50,kcal:260,protein:8,match:83,image:demoRecipeImages.soup,tags:['vegetarian'],servings:4,ingredients:[['Sütőtök',1000,'g',false],['Zöldségalaplé',700,'ml',false],['Habtejszín',100,'ml',false],['Feta',80,'g',false],['Zsálya',1,'csokor',false]],description:'Bársonyos, sütőben karamellizált sütőtök-krémleves morzsolt fetával és ropogós zsályával.'}
];

export const defaultPantry: PantryItem[] = [
  {id:1,name:'Paradicsom',qty:6,unit:'db',category:'Zöldség és gyümölcs',expires:null,note:''},
  {id:2,name:'Citrom',qty:2,unit:'db',category:'Zöldség és gyümölcs',expires:null,note:''},
  {id:3,name:'Bazsalikom',qty:1,unit:'csokor',category:'Zöldség és gyümölcs',expires:null,note:''},
  {id:4,name:'Tojás',qty:8,unit:'db',category:'Hűtő',expires:null,note:''},
  {id:5,name:'Parmezán',qty:120,unit:'g',category:'Hűtő',expires:null,note:''},
  {id:6,name:'Rigatoni',qty:500,unit:'g',category:'Szárazáru',expires:null,note:''},
  {id:7,name:'Rizs',qty:800,unit:'g',category:'Szárazáru',expires:null,note:''},
  {id:8,name:'Füstölt paprika',qty:null,unit:'',category:'Fűszerek',expires:null,note:''}
];
export const defaultShopping: ShoppingItem[] =[
  {id:1,name:'Lazacfilé',qty:'300 g',source:'Miso-mázas lazac',bought:false},
  {id:2,name:'Pak choi',qty:'2 db',source:'Miso-mázas lazac',bought:false},
  {id:3,name:'Feta',qty:'80 g',source:'Shakshuka fetával',bought:true}
];


export const navItems = [
 {route:'discover', label:'Felfedezés', icon:'✦'}, {route:'pantry', label:'Kamrám', icon:'▦'},
 {route:'favorites', label:'Kedvencek', icon:'♡'}, {route:'shopping', label:'Lista', icon:'✓'}, {route:'profile', label:'Profil', icon:'◉'}
] as const;
/** Pantry shelves. 'Egyéb' also holds older items saved without a category. */
export const categories = ['Zöldség és gyümölcs', 'Hűtő', 'Szárazáru', 'Fűszerek', 'Egyéb'];
