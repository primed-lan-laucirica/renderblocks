// Reference data frozen for offline play. Z is the one-based position in this list.
// Symbols, US names, groups, phases and neutral configurations: PubChem
// https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON
// Use the 7p ground state for Lr per NIST
// https://pml.nist.gov/cgi-bin/Elements/elInfo.pl?context=text&element=103
// Abridged standard atomic weights (CIAAW 2024). Null means no standard weight.
// https://ciaaw.org/abridged-atomic-weights.htm
// A is one example mass number, never the rounded weight. Choose the most
// abundant isotope in the NIST table, otherwise an IUPAC (May 2022) example.
// https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=&ascii=ascii2&isotype=all
// https://iupac.org/wp-content/uploads/2022/05/IUPAC_Periodic_Table-04May22.pdf

export const families = {
  'Alkali metal': '#ff7da7',
  'Alkaline earth metal': '#ffad69',
  'Transition metal': '#ffd561',
  'Post-transition metal': '#6de2a5',
  'Metalloid': '#51cbea',
  'Nonmetal': '#c9b7ff',
  'Halogen': '#ff736c',
  'Noble gas': '#79adff',
  'Lanthanide': '#62eee6',
  'Actinide': '#e8a0ef',
}
export type Family = keyof typeof families

type Entry = [symbol:string, name:string, weight:string|null, mass:number, config:string, state:string, family:Family]

const data: Entry[] = [
  ['H','Hydrogen','1.0080',1,'1s1','Gas','Nonmetal'],
  ['He','Helium','4.0026',4,'1s2','Gas','Noble gas'],
  ['Li','Lithium','6.94',7,'[He]2s1','Solid','Alkali metal'],
  ['Be','Beryllium','9.0122',9,'[He]2s2','Solid','Alkaline earth metal'],
  ['B','Boron','10.81',11,'[He]2s2 2p1','Solid','Metalloid'],
  ['C','Carbon','12.011',12,'[He]2s2 2p2','Solid','Nonmetal'],
  ['N','Nitrogen','14.007',14,'[He]2s2 2p3','Gas','Nonmetal'],
  ['O','Oxygen','15.999',16,'[He]2s2 2p4','Gas','Nonmetal'],
  ['F','Fluorine','18.998',19,'[He]2s2 2p5','Gas','Halogen'],
  ['Ne','Neon','20.180',20,'[He]2s2 2p6','Gas','Noble gas'],
  ['Na','Sodium','22.990',23,'[Ne]3s1','Solid','Alkali metal'],
  ['Mg','Magnesium','24.305',24,'[Ne]3s2','Solid','Alkaline earth metal'],
  ['Al','Aluminum','26.982',27,'[Ne]3s2 3p1','Solid','Post-transition metal'],
  ['Si','Silicon','28.085',28,'[Ne]3s2 3p2','Solid','Metalloid'],
  ['P','Phosphorus','30.974',31,'[Ne]3s2 3p3','Solid','Nonmetal'],
  ['S','Sulfur','32.06',32,'[Ne]3s2 3p4','Solid','Nonmetal'],
  ['Cl','Chlorine','35.45',35,'[Ne]3s2 3p5','Gas','Halogen'],
  ['Ar','Argon','39.95',40,'[Ne]3s2 3p6','Gas','Noble gas'],
  ['K','Potassium','39.098',39,'[Ar]4s1','Solid','Alkali metal'],
  ['Ca','Calcium','40.078',40,'[Ar]4s2','Solid','Alkaline earth metal'],
  ['Sc','Scandium','44.956',45,'[Ar]4s2 3d1','Solid','Transition metal'],
  ['Ti','Titanium','47.867',48,'[Ar]4s2 3d2','Solid','Transition metal'],
  ['V','Vanadium','50.942',51,'[Ar]4s2 3d3','Solid','Transition metal'],
  ['Cr','Chromium','51.996',52,'[Ar]3d5 4s1','Solid','Transition metal'],
  ['Mn','Manganese','54.938',55,'[Ar]4s2 3d5','Solid','Transition metal'],
  ['Fe','Iron','55.845',56,'[Ar]4s2 3d6','Solid','Transition metal'],
  ['Co','Cobalt','58.933',59,'[Ar]4s2 3d7','Solid','Transition metal'],
  ['Ni','Nickel','58.693',58,'[Ar]4s2 3d8','Solid','Transition metal'],
  ['Cu','Copper','63.546',63,'[Ar]4s1 3d10','Solid','Transition metal'],
  ['Zn','Zinc','65.38',64,'[Ar]4s2 3d10','Solid','Transition metal'],
  ['Ga','Gallium','69.723',69,'[Ar]4s2 3d10 4p1','Solid','Post-transition metal'],
  ['Ge','Germanium','72.630',74,'[Ar]4s2 3d10 4p2','Solid','Metalloid'],
  ['As','Arsenic','74.922',75,'[Ar]4s2 3d10 4p3','Solid','Metalloid'],
  ['Se','Selenium','78.971',80,'[Ar]4s2 3d10 4p4','Solid','Nonmetal'],
  ['Br','Bromine','79.904',79,'[Ar]4s2 3d10 4p5','Liquid','Halogen'],
  ['Kr','Krypton','83.798',84,'[Ar]4s2 3d10 4p6','Gas','Noble gas'],
  ['Rb','Rubidium','85.468',85,'[Kr]5s1','Solid','Alkali metal'],
  ['Sr','Strontium','87.62',88,'[Kr]5s2','Solid','Alkaline earth metal'],
  ['Y','Yttrium','88.906',89,'[Kr]5s2 4d1','Solid','Transition metal'],
  ['Zr','Zirconium','91.222',90,'[Kr]5s2 4d2','Solid','Transition metal'],
  ['Nb','Niobium','92.906',93,'[Kr]5s1 4d4','Solid','Transition metal'],
  ['Mo','Molybdenum','95.95',98,'[Kr]5s1 4d5','Solid','Transition metal'],
  ['Tc','Technetium',null,97,'[Kr]5s2 4d5','Solid','Transition metal'],
  ['Ru','Ruthenium','101.07',102,'[Kr]5s1 4d7','Solid','Transition metal'],
  ['Rh','Rhodium','102.91',103,'[Kr]5s1 4d8','Solid','Transition metal'],
  ['Pd','Palladium','106.42',106,'[Kr]4d10','Solid','Transition metal'],
  ['Ag','Silver','107.87',107,'[Kr]5s1 4d10','Solid','Transition metal'],
  ['Cd','Cadmium','112.41',114,'[Kr]5s2 4d10','Solid','Transition metal'],
  ['In','Indium','114.82',115,'[Kr]5s2 4d10 5p1','Solid','Post-transition metal'],
  ['Sn','Tin','118.71',120,'[Kr]5s2 4d10 5p2','Solid','Post-transition metal'],
  ['Sb','Antimony','121.76',121,'[Kr]5s2 4d10 5p3','Solid','Metalloid'],
  ['Te','Tellurium','127.60',130,'[Kr]5s2 4d10 5p4','Solid','Metalloid'],
  ['I','Iodine','126.90',127,'[Kr]5s2 4d10 5p5','Solid','Halogen'],
  ['Xe','Xenon','131.29',132,'[Kr]5s2 4d10 5p6','Gas','Noble gas'],
  ['Cs','Cesium','132.91',133,'[Xe]6s1','Solid','Alkali metal'],
  ['Ba','Barium','137.33',138,'[Xe]6s2','Solid','Alkaline earth metal'],
  ['La','Lanthanum','138.91',139,'[Xe]6s2 5d1','Solid','Lanthanide'],
  ['Ce','Cerium','140.12',140,'[Xe]6s2 4f1 5d1','Solid','Lanthanide'],
  ['Pr','Praseodymium','140.91',141,'[Xe]6s2 4f3','Solid','Lanthanide'],
  ['Nd','Neodymium','144.24',142,'[Xe]6s2 4f4','Solid','Lanthanide'],
  ['Pm','Promethium',null,145,'[Xe]6s2 4f5','Solid','Lanthanide'],
  ['Sm','Samarium','150.36',152,'[Xe]6s2 4f6','Solid','Lanthanide'],
  ['Eu','Europium','151.96',153,'[Xe]6s2 4f7','Solid','Lanthanide'],
  ['Gd','Gadolinium','157.25',158,'[Xe]6s2 4f7 5d1','Solid','Lanthanide'],
  ['Tb','Terbium','158.93',159,'[Xe]6s2 4f9','Solid','Lanthanide'],
  ['Dy','Dysprosium','162.50',164,'[Xe]6s2 4f10','Solid','Lanthanide'],
  ['Ho','Holmium','164.93',165,'[Xe]6s2 4f11','Solid','Lanthanide'],
  ['Er','Erbium','167.26',166,'[Xe]6s2 4f12','Solid','Lanthanide'],
  ['Tm','Thulium','168.93',169,'[Xe]6s2 4f13','Solid','Lanthanide'],
  ['Yb','Ytterbium','173.05',174,'[Xe]6s2 4f14','Solid','Lanthanide'],
  ['Lu','Lutetium','174.97',175,'[Xe]6s2 4f14 5d1','Solid','Lanthanide'],
  ['Hf','Hafnium','178.49',180,'[Xe]6s2 4f14 5d2','Solid','Transition metal'],
  ['Ta','Tantalum','180.95',181,'[Xe]6s2 4f14 5d3','Solid','Transition metal'],
  ['W','Tungsten','183.84',184,'[Xe]6s2 4f14 5d4','Solid','Transition metal'],
  ['Re','Rhenium','186.21',187,'[Xe]6s2 4f14 5d5','Solid','Transition metal'],
  ['Os','Osmium','190.23',192,'[Xe]6s2 4f14 5d6','Solid','Transition metal'],
  ['Ir','Iridium','192.22',193,'[Xe]6s2 4f14 5d7','Solid','Transition metal'],
  ['Pt','Platinum','195.08',195,'[Xe]6s1 4f14 5d9','Solid','Transition metal'],
  ['Au','Gold','196.97',197,'[Xe]6s1 4f14 5d10','Solid','Transition metal'],
  ['Hg','Mercury','200.59',202,'[Xe]6s2 4f14 5d10','Liquid','Transition metal'],
  ['Tl','Thallium','204.38',205,'[Xe]6s2 4f14 5d10 6p1','Solid','Post-transition metal'],
  ['Pb','Lead','207.2',208,'[Xe]6s2 4f14 5d10 6p2','Solid','Post-transition metal'],
  ['Bi','Bismuth','208.98',209,'[Xe]6s2 4f14 5d10 6p3','Solid','Post-transition metal'],
  ['Po','Polonium',null,209,'[Xe]6s2 4f14 5d10 6p4','Solid','Metalloid'],
  ['At','Astatine',null,210,'[Xe]6s2 4f14 5d10 6p5','Likely solid','Halogen'],
  ['Rn','Radon',null,222,'[Xe]6s2 4f14 5d10 6p6','Gas','Noble gas'],
  ['Fr','Francium',null,223,'[Rn]7s1','Likely solid','Alkali metal'],
  ['Ra','Radium',null,226,'[Rn]7s2','Solid','Alkaline earth metal'],
  ['Ac','Actinium',null,227,'[Rn]7s2 6d1','Solid','Actinide'],
  ['Th','Thorium','232.04',232,'[Rn]7s2 6d2','Solid','Actinide'],
  ['Pa','Protactinium','231.04',231,'[Rn]7s2 5f2 6d1','Solid','Actinide'],
  ['U','Uranium','238.03',238,'[Rn]7s2 5f3 6d1','Solid','Actinide'],
  ['Np','Neptunium',null,237,'[Rn]7s2 5f4 6d1','Solid','Actinide'],
  ['Pu','Plutonium',null,244,'[Rn]7s2 5f6','Solid','Actinide'],
  ['Am','Americium',null,243,'[Rn]7s2 5f7','Solid','Actinide'],
  ['Cm','Curium',null,247,'[Rn]7s2 5f7 6d1','Solid','Actinide'],
  ['Bk','Berkelium',null,247,'[Rn]7s2 5f9','Solid','Actinide'],
  ['Cf','Californium',null,251,'[Rn]7s2 5f10','Solid','Actinide'],
  ['Es','Einsteinium',null,252,'[Rn]7s2 5f11','Solid','Actinide'],
  ['Fm','Fermium',null,257,'[Rn]5f12 7s2','Unknown','Actinide'],
  ['Md','Mendelevium',null,258,'[Rn]7s2 5f13','Unknown','Actinide'],
  ['No','Nobelium',null,259,'[Rn]7s2 5f14','Unknown','Actinide'],
  ['Lr','Lawrencium',null,262,'[Rn]7s2 5f14 7p1','Unknown','Actinide'],
  ['Rf','Rutherfordium',null,267,'[Rn]7s2 5f14 6d2','Unknown','Transition metal'],
  ['Db','Dubnium',null,268,'[Rn]7s2 5f14 6d3','Unknown','Transition metal'],
  ['Sg','Seaborgium',null,269,'[Rn]7s2 5f14 6d4','Unknown','Transition metal'],
  ['Bh','Bohrium',null,270,'[Rn]7s2 5f14 6d5','Unknown','Transition metal'],
  ['Hs','Hassium',null,269,'[Rn]7s2 5f14 6d6','Unknown','Transition metal'],
  ['Mt','Meitnerium',null,277,'[Rn]7s2 5f14 6d7','Unknown','Transition metal'],
  ['Ds','Darmstadtium',null,281,'[Rn]7s2 5f14 6d8','Unknown','Transition metal'],
  ['Rg','Roentgenium',null,282,'[Rn]7s2 5f14 6d9','Unknown','Transition metal'],
  ['Cn','Copernicium',null,285,'[Rn]7s2 5f14 6d10','Unknown','Transition metal'],
  ['Nh','Nihonium',null,286,'[Rn]5f14 6d10 7s2 7p1','Unknown','Post-transition metal'],
  ['Fl','Flerovium',null,290,'[Rn]7s2 7p2 5f14 6d10','Unknown','Post-transition metal'],
  ['Mc','Moscovium',null,290,'[Rn]7s2 7p3 5f14 6d10','Unknown','Post-transition metal'],
  ['Lv','Livermorium',null,293,'[Rn]7s2 7p4 5f14 6d10','Unknown','Post-transition metal'],
  ['Ts','Tennessine',null,294,'[Rn]7s2 7p5 5f14 6d10','Unknown','Halogen'],
  ['Og','Oganesson',null,294,'[Rn]7s2 7p6 5f14 6d10','Unknown','Noble gas'],
]

const ends = [2,10,18,36,54,86,118]
export function position(z:number) {
  const p = ends.findIndex(end => z<=end)
  const offset = z-(ends[p-1] ?? 0)
  const series = p>=5 && offset>=3 && offset<=17
  const group = series ? null : offset<=2 && z!==2 ? offset : 18+z-ends[p]
  return { period:p+1, group, row:series ? p+3 : p+1, column:group ?? offset+1 }
}

export type Atom = ReturnType<typeof position> & {
  z:number
  electrons:number
  name:string
  symbol:string
  mass:number
  weight:string|null
  family:Family
  state:string
  config:string
  shells:number[]
  color:string
}

// Expand the noble gas core. Subshells need not fill in order. Pd has four
// occupied shells in period five and there are several inner-shell shifts.
function build() {
  const bySymbol = new Map<string, Atom>()
  return data.map(([symbol,name,weight,mass,config,state,family],i) => {
    const core = /^\[(\w+)\]/.exec(config)
    const shells = core ? [...bySymbol.get(core[1])!.shells] : []
    for (const [,level,count] of config.matchAll(/(\d)[spdf](\d+)/g)) {
      const slot = Number(level)-1
      shells[slot] = (shells[slot] ?? 0) + Number(count)
    }
    const z = i+1
    const el = {z,electrons:z,symbol,name,weight,mass,config,state,family,shells,color:families[family],...position(z)}
    bySymbol.set(symbol,el)
    return el
  })
}

export const elements = build()
export const atom = (z:number) => elements[z-1]
export const maxZ = elements.length

export function resume(value:unknown) {
  const z = Number(value)
  return Number.isInteger(z) && z>0 && z<=maxZ ? z : 1
}
