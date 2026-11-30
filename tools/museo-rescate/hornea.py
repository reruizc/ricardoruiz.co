"""Calcula la luz de una sala del museo. Entrada: el JSON que entrega __museo.exportaLuz(i).
   blender -b -P tools/museo-rescate/hornea.py -- sala.json mercado [muestras] [lado]
Salida: museo-rescate/luz/<nombre>.{json,bin,webp}: UV del atlas + sombra por vértice + atlas de irradiancia."""
import bpy, sys, json, base64, os, math, struct, array, time, subprocess
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; ENT, NOM = A[0], A[1]; MUE = int(A[2]) if len(A) > 2 else 512; LADO = int(A[3]) if len(A) > 3 else 2048
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); SAL = os.path.join(RAIZ, 'museo-rescate', 'luz'); D = json.load(open(ENT)); t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True if d.type == 'METAL' else False) for d in pr.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = MUE; sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 6; sc.cycles.use_denoising = False; sc.cycles.sample_clamp_indirect = 4
f32 = lambda s: np.frombuffer(base64.b64decode(s), '<f4').reshape(-1, 3); bl = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)     # página (x,y,z) → Blender (x,−z,y)
def mat(c, emi=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial')
    s = n.new('ShaderNodeEmission' if emi else 'ShaderNodeBsdfDiffuse'); s.inputs['Color'].default_value = (*[min(.92, max(.01, x)) for x in c[:3]], 1)
    if emi: s.inputs['Strength'].default_value = emi
    m.node_tree.links.new(s.outputs[0], o.inputs['Surface']); return m
def malla(nom, P, F, m, suave=False):
    me = bpy.data.meshes.new(nom); me.from_pydata(P.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); me.materials.append(m); [setattr(p, 'use_smooth', suave) for p in me.polygons] if suave else None; return o
tri = lambda n: np.arange(n).reshape(-1, 3)
# atlas: todo en una sola malla, sin soldar vértices, para que el orden sea el de la página
Ps = [bl(f32(x['p'])) for x in D['atlas']]; n_at = [len(p) for p in Ps]; P = np.concatenate(Ps); M = {}; at = malla('atlas', P, tri(len(P)), mat((.8, .8, .8))); at.data.materials.clear(); k = 0
for x, n in zip(D['atlas'], n_at):
    c = tuple(round(v, 3) for v in x['c'])
    if c not in M: M[c] = len(at.data.materials); at.data.materials.append(mat(c))
    for t in range(n // 3): at.data.polygons[k + t].material_index = M[c]
    k += n // 3
# UV: un rectángulo por cara plana (dos triángulos seguidos), escala según área; empaque de Blender
at.data.uv_layers.new(name='UV'); bpy.context.view_layer.objects.active = at; at.select_set(True)
uv = np.zeros((len(P), 2)); N = len(P) // 3; rec = []; t = 0; fin = np.cumsum([n // 3 for n in n_at]); malla_de = np.searchsorted(fin, np.arange(N), side='right')
def normal(t): a, b, c = P[3 * t:3 * t + 3]; n = np.cross(b - a, c - a); l = np.linalg.norm(n); return n / l if l > 1e-12 else np.array([0., 0, 1])
while t < N:                             # una carta por cara plana: todos los triángulos seguidos de la misma malla que caen en el mismo plano
    n0 = normal(t); a = P[3 * t]; q = t + 1
    while q < N and malla_de[q] == malla_de[t] and np.dot(normal(q), n0) > .9995 and abs(np.dot(P[3 * q] - a, n0)) < 2e-3: q += 1
    ej = np.array([1., 0, 0]) if abs(n0[2]) > .9 else np.array([0., 0, 1]); u = np.cross(ej, n0); u /= np.linalg.norm(u); v = np.cross(n0, u); S = P[3 * t:3 * q]; k = np.stack([S @ u, S @ v], 1); k -= k.min(0); uv[3 * t:3 * q] = k; w, h = k.max(0); rec.append([3 * t, 3 * (q - t), w, h]); t = q
def empaca(esc, mar):
    R = []
    for i, q, w, h in rec: gw, gh = w * esc + 2 * mar, h * esc + 2 * mar; g = gh > gw; R.append((i, q, max(gw, gh), min(gw, gh), g))
    R.sort(key=lambda r: -r[3]); x = y = fila = 0; out = {}
    for i, q, a, b, g in R:
        a = min(a, LADO)
        if x + a > LADO: x, y, fila = 0, y + fila, 0
        if y + b > LADO: return None
        out[i] = (x, y, g); x += a; fila = max(fila, b)
    return out
lo, hi = 1, 400
for _ in range(24):
    m = (lo + hi) / 2
    if empaca(m, 3) and max(max(r[2], r[3]) for r in rec) * m + 6 <= LADO: lo = m
    else: hi = m
pk = empaca(lo, 3); print('ATLAS', LADO, 'px/m', round(lo, 1), 'caras', len(rec))
for i, q, w, h in rec:
    x, y, g = pk[i]; S = uv[i:i + q].copy()
    if g: S = np.stack([S[:, 1], S[:, 0]], 1)
    uv[i:i + q] = (S * lo + 3 + np.array([x, y])) / LADO
at.data.uv_layers[0].data.foreach_set('uv', uv.astype('f4').ravel())
# objetos por vértice
VE = []
for x in D['vert']: p = bl(f32(x['p'])); f = np.frombuffer(base64.b64decode(x['i']), '<u4').reshape(-1, 3).astype(int); o = malla('v', p, f, mat(x['c']), True); ca = o.data.color_attributes.new('luz', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca; VE.append(o)
for x in D['otros']: p = bl(f32(x['p'])); malla('o', p, tri(len(p)), mat(x['c']))
for x in D['luces']: p = bl(f32(x['p'])); malla('luz', p, tri(len(p)), mat([1, .985, .955] if x['k'] == 1 and not D['oscuro'] else x['c'], (17 if not D['oscuro'] else 7) * x['k'] if x['k'] == 1 else .42 * x['k']))
def foco(dest, desde, en, ang=62, rad=.1, col=(1, .935, .85)):
    l = bpy.data.lights.new('f', 'SPOT'); l.energy = en; l.spot_size = math.radians(ang); l.spot_blend = .85; l.shadow_soft_size = rad; l.color = col; o = bpy.data.objects.new('f', l); sc.collection.objects.link(o); o.location = desde; o.rotation_euler = (dest - desde).to_track_quat('-Z', 'Y').to_euler()
for x, y, z, ry, w, h in D['focos']:     # focos de riel por panel, como en una galería: uno cada 2 m de ancho, abiertos hacia abajo para bañar el estante
    n = Vector((math.sin(ry), -math.cos(ry), 0)); lat = Vector((math.cos(ry), math.sin(ry), 0)); k = max(1, round(w / 1.9))
    for q in range(k): b = Vector((x, -z, min(y, 1.75))) + lat * ((q + .5) / k - .5) * w; foco(b, b + n * 2.3 + Vector((0, 0, D['h'] - .25 - b.z)), 330 if not D['oscuro'] else 170)
for f in D.get('extra', []): foco(Vector((f[0], -f[2], f[1])), Vector((f[3], -f[5], f[4])), f[6], f[7])
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.9, .95, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3 if not D['oscuro'] else .04
# hornear
img = bpy.data.images.new('b', LADO, LADO, float_buffer=True, alpha=False)
for m in at.data.materials: nd = m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = img; m.node_tree.nodes.active = nd
bk = sc.render.bake; bk.use_pass_direct = bk.use_pass_indirect = True; bk.use_pass_color = False; bk.margin = 4
def solo(o): [x.select_set(False) for x in sc.objects]; o.select_set(True); bpy.context.view_layer.objects.active = o
solo(at); bk.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(type='DIFFUSE'); px = np.empty(LADO * LADO * 4, 'f4'); img.pixels.foreach_get(px); px = px.reshape(LADO, LADO, 4)[:, :, :3]; print('atlas', round(time.time() - t0), 's')
bk.target = 'VERTEX_COLORS'; sc.cycles.samples = max(64, MUE // 4); VV = []
for o in VE: solo(o); bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS'); c = np.empty(len(o.data.vertices) * 4, 'f4'); o.data.color_attributes['luz'].data.foreach_get('color', c); VV.append(c.reshape(-1, 4)[:, :3])
# limpieza de ruido (OpenImageDenoise del compositor)
try:
    im2 = bpy.data.images.new('lim', LADO, LADO, float_buffer=True, alpha=False); im2.pixels.foreach_set(np.concatenate([px, np.ones((LADO, LADO, 1), 'f4')], 2).ravel()); im2.update(); ent = ENT + '.exr'; im2.file_format = 'OPEN_EXR'; im2.filepath_raw = ent; im2.save(); im3 = bpy.data.images.load(ent)
    ng = bpy.data.node_groups.new('c', 'CompositorNodeTree'); ng.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor'); a = ng.nodes.new('CompositorNodeImage'); a.image = im3; b = ng.nodes.new('CompositorNodeDenoise'); c = ng.nodes.new('NodeGroupOutput'); ng.links.new(a.outputs[0], b.inputs[0]); ng.links.new(b.outputs[0], c.inputs[0]); s2 = bpy.data.scenes.new('cmp'); s2.compositing_node_group = ng; s2.render.engine = 'CYCLES'; s2.cycles.samples = 1; s2.camera = bpy.data.objects.new('cc', bpy.data.cameras.new('cc')); s2.collection.objects.link(s2.camera); s2.render.resolution_x = s2.render.resolution_y = LADO; s2.render.resolution_percentage = 100; s2.render.image_settings.file_format = 'OPEN_EXR'; s2.render.image_settings.color_depth = '32'; s2.render.filepath = ENT + '.lim.exr'; s2.view_settings.view_transform = 'Raw'; bpy.ops.render.render(write_still=True, scene='cmp')
    r3 = bpy.data.images.load(ENT + '.lim.exr'); q = np.empty(LADO * LADO * 4, 'f4'); r3.pixels.foreach_get(q); q = q.reshape(LADO, LADO, 4)[:, :, :3]; print('limpio', float(px.mean()), float(q.mean())); px = q if abs(q.mean() / px.mean() - 1) < .15 else px
except Exception as ex: print('SIN LIMPIAR', ex)
print('objetos', round(time.time() - t0), 's'); np.savez(ENT + '.npz', px=px, uv=uv, rec=np.array([r[:2] for r in rec]), v=np.concatenate(VV + [np.zeros((0, 3), 'f4')])); json.dump(dict(osc=int(D['oscuro']), atlas=n_at, vert=[len(x) for x in VV]), open(ENT + '.n', 'w'))
