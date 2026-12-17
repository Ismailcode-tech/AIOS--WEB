"""Build the AIOS headline face. Cap-height is 100 design units, Y increases down."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from pathlib import Path
from string import ascii_uppercase
letters={
 'A':(83,"M0 100L26 0H57L83 100H60L56 82H26L22 100ZM30 63H52L41 16Z"),
 'B':(74,"M3 0H44Q71 0 71 23V30Q71 43 60 48Q73 52 73 68V76Q73 100 46 100H3ZM25 18V40H41Q49 40 49 32V26Q49 18 41 18ZM25 58V82H42Q51 82 51 74V66Q51 58 42 58Z"),
 'C':(76,"M74 41H52V31Q52 18 39 18H37Q24 18 24 31V69Q24 82 37 82H39Q52 82 52 69V59H74V69Q74 101 40 101H36Q2 101 2 69V31Q2 -1 36 -1H40Q74 -1 74 31Z"),
 'D':(78,"M3 0H40Q75 0 75 32V68Q75 100 40 100H3ZM25 19V81H39Q53 81 53 68V32Q53 19 39 19Z"),
 'E':(68,"M3 0H67V19H25V40H64L57 58H25V81H67V100H3Z"),
 'F':(66,"M3 0H66V19H25V42H63L56 61H25V100H3Z"),
 'G':(79,"M76 35H54V31Q54 18 40 18H38Q24 18 24 32V68Q24 82 38 82H40Q54 82 54 70V62H36L42 45H76V70Q76 101 41 101H36Q2 101 2 69V31Q2 -1 36 -1H41Q76 -1 76 31Z"),
 'H':(79,"M3 0H25V39H54V0H76V100H54V59H25V100H3Z"),
 'I':(28,"M3 0H25V100H3Z"),
 'J':(71,"M46 0H68V70Q68 101 36 101H33Q1 101 1 70V57H23V70Q23 82 34 82H35Q46 82 46 70Z"),
 'K':(79,"M3 0H25V41L52 0H77L46 46L78 100H52L31 63L25 72V100H3Z"),
 'L':(63,"M3 0H25V80H63L56 100H3Z"),
 'M':(102,"M3 0H34L51 61L68 0H99V100H78V37L60 100H42L24 37V100H3Z"),
 'N':(81,"M3 0H28L57 61V0H78V100H53L24 39V100H3Z"),
 'O':(79,"M2 31Q2 -1 37 -1H42Q77 -1 77 31V69Q77 101 42 101H37Q2 101 2 69ZM24 32V68Q24 82 38 82H41Q55 82 55 68V32Q55 18 41 18H38Q24 18 24 32Z"),
 'P':(73,"M3 0H43Q72 0 72 27V39Q72 66 43 66H25V100H3ZM25 19V47H40Q50 47 50 38V28Q50 19 40 19Z"),
 'Q':(83,"M2 31Q2 -1 37 -1H42Q77 -1 77 31V67Q77 80 71 87L83 101H60L58 98Q50 101 42 101H37Q2 101 2 69ZM24 32V68Q24 82 38 82H44L31 65H51L55 70V32Q55 18 41 18H38Q24 18 24 32Z"),
 'R':(76,"M3 0H43Q72 0 72 27V36Q72 54 58 60L75 100H51L36 64H25V100H3ZM25 19V45H41Q50 45 50 36V28Q50 19 41 19Z"),
 'S':(75,"M72 32H50V29Q50 17 37 17Q24 17 24 26V28Q24 35 34 37L51 42Q73 48 73 68V73Q73 101 39 101H36Q2 101 2 72V67H24V71Q24 83 38 83Q51 83 51 74V71Q51 64 41 61L24 56Q2 50 2 30V26Q2 -1 36 -1H39Q72 -1 72 28Z"),
 'T':(70,"M0 0H70V20H46V100H24V20H0Z"),
 'U':(79,"M3 0H25V68Q25 82 38 82H41Q54 82 54 68V0H76V69Q76 101 42 101H37Q3 101 3 69Z"),
 'V':(81,"M0 0H24L41 78L58 0H81L55 100H26Z"),
 'W':(111,"M0 0H23L35 72L48 0H65L78 72L89 0H111L92 100H66L56 42L45 100H19Z"),
 'X':(78,"M0 0H25L39 30L54 0H78L52 48L79 100H54L39 67L23 100H-1L26 49Z"),
 'Y':(78,"M0 0H24L39 40L55 0H79L50 63V100H28V63Z"),
 'Z':(70,"M2 0H68V18L27 81H68V100H1V82L42 19H2Z"),
 '?':(73,"M1 35V29Q1 -1 34 -1H39Q71 -1 71 26V30Q71 45 55 55L49 59Q44 62 44 69V71H23V65Q23 53 35 45L43 39Q49 35 49 29V27Q49 17 37 17H35Q23 17 23 29V35ZM23 79H44V100H23Z"),
 '.':(27,"M3 79H24V100H3Z"),' ':(23,''),'.notdef':(75,'M6 0H69V100H6ZM12 6V94H63V6Z')}
names={' ':'space','?':'question','.':'period'}
font=FontBuilder(1000,isTTF=True)
font.setupGlyphOrder(['.notdef']+list(ascii_uppercase)+list(names.values()))
font.setupCharacterMap({ord(k):names.get(k,k) for k in letters if len(k)==1})
glyphs={};metrics={};adv={}
for k,(width,d) in letters.items():
 pen=TTGlyphPen(None)
 if d:parse_path(d,TransformPen(Cu2QuPen(pen,.7),(8,0,0,-8,12,900)))
 n=names.get(k,k)
 glyphs[n]=pen.glyph()
 adv[k]=(width+3)*8
 metrics[n]=(adv[k],min([x for x,y in glyphs[n].coordinates],default=0))
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=1000,descent=0)
font.setupNameTable({'familyName':'AIOS Display','styleName':'Bold','uniqueFontIdentifier':'AIOSDisplay-Bold-1.0','fullName':'AIOS Display Bold','psName':'AIOSDisplay-Bold','version':'Version 1.0'})
font.setupOS2(sTypoAscender=1000,sTypoDescender=0,sTypoLineGap=0,usWinAscent=1000,usWinDescent=0,usWeightClass=700,sCapHeight=800)
font.setupPost()
font.setupMaxp()
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
# Open up adjoining flat terminals. Pull diagonals and punctuation in.
addOpenTypeFeaturesFromString(font.font, """
languagesystem DFLT dflt;
languagesystem latn dflt;
feature kern {
  pos W H 6;
  pos A T -42;
  pos E T 24;
  pos T S 9;
  pos T H 12;
  pos E X 26;
  pos X T 28;
  pos C Y -10;
  pos Y C -16;
  pos L E 10;
  pos E question 9;
  pos P A -30;
  pos S T 10;
  pos I T 14;
  pos T period -62;
  pos F A -42;
} kern;
""")
root=Path(__file__).resolve().parent
font.save(root/'AIOSDisplay.ttf')
font.font.flavor='woff'
font.save(root/'AIOSDisplay.woff')
for s in ['WHAT GETS THE','NEXT CYCLE?','PUSH IT PAST','THE LIMIT.','INSIDE AIOS.','FAQ','GET IN TOUCH']:
 print(s,sum(adv[c] for c in s)/1000)
