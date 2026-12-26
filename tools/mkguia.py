import base64,io,json,unicodedata,sys
from PIL import Image
SRC='/home/claude/fedb/data-everkinetic/dist/'
# nombre del ejercicio -> (id Everkinetic, es_variante)
M="""Abdominal Corto en Banco Declinado:0292;Abducción de Cadera (Máquina):0156;Aducción de Cadera (Máquina):0157;Crunch en polea:0288*;
Curl Martillo (Cable):0216;Curl con Barra EZ:0226;Curl con mancuernas:0224;Curl de Pierna Sentado:0119;Curl en polea:0212;Curl femoral:0117;
Curl inclinado con mancuernas:0228;Curl martillo:0227;Curl predicador (mancuerna):0249;Curl predicador (máquina):0236;Dominadas:0087;
Elevaciones laterales:0018;Elevación de Gemelos Sentado:0279;Elevación de Gemelos de Pie (Máquina):0282;Elevación de piernas:0021*;
Encogimientos con mancuernas:0005;Extensión de Espalda (Hiperextensión con peso):0103;Extensión de Tríceps a un Brazo (Cable):0166;
Extensión de cuádriceps:0142;Extensión de tríceps en polea:0205;Jalón de Tríceps en Polea:0205;Jalón de tríceps con cuerda:0206;Fondos:0172;
Hack squat:0123;Jalón agarre supino:0093;Jalón al Pecho - Agarre Cerrado (Cable):0096;Jalón de dorsales con brazos rectos (polea):0092;
Jalón con cuerda de brazos rectos:0092*;Prensa:0127;Press de Piernas:0127;Press de Pantorrilla (Máquina):0273;Press de banca con mancuernas:0055;
Press de hombro con mancuernas:0038*;Press de pecho en máquina:0066;Press declinado en máquina:0085;Press francés:0183;Press inclinado con barra:0043;
Press inclinado con mancuernas:0061;Press inclinado en Smith:0081;Pájaros:0032*;Remo Sentado con Agarre en V (Cable):0025;
Remo Sentado con Cable - Agarre Recto:0025*;Remo en polea baja:0025;Remo en T:0029;Vuelos Posteriores (Cable):0035;Press de banca:0042;Sentadilla:0122;
Peso muerto:0099;Peso muerto rumano:0118;Press militar:0004*;Flexiones:0077;Sentadilla frontal:0138;Zancadas con barra:0114;Curl con barra:0211;
Press cerrado:0049;Elevaciones frontales:0033;Aperturas con mancuernas:0056;Aperturas inclinadas con mancuernas:0062;Aperturas en polea:0057;
Pullover con mancuerna:0046;Encogimientos con barra:0030;Dominadas supinas:0090*;Dominadas agarre ancho:0091"""
titles={e['id']:e['title'] for e in json.load(open(SRC+'exercises.json'))}
names={e['name'] for e in json.load(open('forja-mis-datos.json')).get('exercises') or json.load(open('forja-mis-datos.json'))['db']['exercises']}
def plain(t): return ''.join(c for c in unicodedata.normalize('NFD',t) if not '\u0300'<=c<='\u036f').lower()
def enc(i,s):
    im=Image.open(f'{SRC}png/{i}-{s}.png').convert('RGBA'); bg=Image.new('RGBA',im.size,'white'); bg.alpha_composite(im); return bg.convert('L')
m={};img={}
for part in M.replace('\n','').split(';'):
    n,i=part.split(':'); v=i.endswith('*'); i=i.rstrip('*')
    if n not in names: print('NOMBRE NO EXISTE',n)
    m[plain(n)]=[i,1] if v else [i]
    if i not in img:
        out=[]
        for s in ('relaxation','tension'):
            im=enc(i,s); im.thumbnail((420,420)); o=io.BytesIO(); im.save(o,'WEBP',quality=72,method=6)
            out.append('data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode())
        img[i]=[titles[i]]+out
open('guia.js','w').write('// Ilustraciones: Everkinetic (github.com/everkinetic/data), licencia CC BY-SA 4.0.\n// https://creativecommons.org/licenses/by-sa/4.0/ — convertidas a WebP en gris, fondo blanco y tamaño reducido.\nwindow.GUIA='+json.dumps({'m':m,'img':img},ensure_ascii=False,separators=(',',':'))+';\n')
print(len(m),len(img))
