'use strict';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = s => document.querySelector(s);

/* Datos de práctica */
const base = [
  { id: 1, nombre: 'Teclado mecanico', precio: 120, categoria: 'Perifericos' },
  { id: 2, nombre: 'Mouse inalambrico', precio: 45, categoria: 'Perifericos' },
  { id: 3, nombre: 'Monitor 27 pulgadas', precio: 320, categoria: 'Pantallas' },
  { id: 4, nombre: 'Camara web HD', precio: 60, categoria: 'Perifericos' }
];
const usuarios = [{ id: 1, nombre: 'Ana' }, { id: 2, nombre: 'Luis' }, { id: 3, nombre: 'Marta' }];
const compras = [
  { id: 1, usuario_id: 1, producto: 'Teclado mecanico', total: 120 },
  { id: 2, usuario_id: 1, producto: 'Mouse inalambrico', total: 45 },
  { id: 3, usuario_id: 2, producto: 'Monitor 27 pulgadas', total: 320 },
  { id: 4, usuario_id: 1, producto: 'Camara web HD', total: 60 },
  { id: 5, usuario_id: 3, producto: 'Mouse inalambrico', total: 45 }
];
const tabla = rows => {
  if (!rows.length) return '<p class="msg">Resultado: 0 filas.</p>';
  const k = Object.keys(rows[0]);
  return '<div class="tw"><table><thead><tr>' + k.map(c => `<th>${esc(c)}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + k.map(c => `<td>${esc(r[c])}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
};

/* Interfaces de los ejemplos interactivos */
const UI = {
  crud: `<div class="w"><div class="ttl">Practica CRUD sobre la tabla productos</div>
    <div class="row"><input data-f="nombre" placeholder="Nombre del producto"><input data-f="precio" type="number" placeholder="Precio"><input data-f="id" type="number" placeholder="ID (para UPDATE o DELETE)"></div>
    <div class="row"><button data-a="ins" type="button">INSERT</button><button data-a="sel" type="button">SELECT</button><button data-a="upd" type="button">UPDATE precio</button><button data-a="del" type="button">DELETE</button></div>
    <pre class="sql"></pre><div class="res"></div></div>`,
  filtro: `<div class="w"><div class="ttl">Combina WHERE, LIKE y ORDER BY</div>
    <div class="row"><input data-f="q" placeholder="Texto a buscar con LIKE (ejemplo: mouse)"><input data-f="max" type="number" placeholder="Precio maximo (WHERE)">
    <select data-f="ord"><option value="precio ASC">precio ascendente</option><option value="precio DESC">precio descendente</option><option value="nombre ASC">nombre A-Z</option></select></div>
    <pre class="sql"></pre><div class="res"></div></div>`,
  rel: `<div class="w"><div class="ttl">Relación uno a muchos: un usuario tiene muchas compras</div>
    <div class="row"><select data-f="u">${usuarios.map(u => `<option value="${u.id}">${u.nombre}</option>`).join('')}</select></div>
    <pre class="sql"></pre><div class="res"></div></div>`,
  form: `<div class="w"><div class="ttl">Formulario de contacto conectado a una base de datos simulada</div>
    <div class="row"><input data-f="nombre" placeholder="Nombre"><input data-f="correo" placeholder="Correo electrónico"></div>
    <div class="row"><textarea data-f="mensaje" rows="2" placeholder="Mensaje"></textarea></div>
    <div class="row"><button data-a="enviar" type="button">Enviar (POST)</button></div>
    <pre class="sql"></pre><div class="res"></div></div>`
};

/* Lógica de los ejemplos */
const WIDGETS = {
  crud(el) {
    let rows = base.map(r => ({ ...r })), next = 5;
    const g = f => el.querySelector(`[data-f=${f}]`).value.trim();
    const sql = el.querySelector('.sql'), res = el.querySelector('.res');
    const show = (q, m) => { sql.textContent = q; res.innerHTML = (m ? `<p class="msg">${esc(m)}</p>` : '') + tabla(rows); };
    el.addEventListener('click', e => {
      const a = e.target.dataset.a; if (!a) return;
      const n = g('nombre'), p = parseFloat(g('precio')), id = parseInt(g('id'), 10);
      if (a === 'ins') {
        if (!n || isNaN(p)) return show('-- Faltan datos', 'Escribe nombre y precio para insertar.');
        rows.push({ id: next++, nombre: n, precio: p, categoria: 'General' });
        show(`INSERT INTO productos (nombre, precio, categoria)\nVALUES ('${n}', ${p}, 'General');`, '1 fila insertada.');
      } else if (a === 'upd') {
        const r = rows.find(x => x.id === id);
        if (!r || isNaN(p)) return show('-- Faltan datos', 'Indica un ID existente y el nuevo precio.');
        r.precio = p; show(`UPDATE productos SET precio = ${p} WHERE id = ${id};`, '1 fila actualizada.');
      } else if (a === 'del') {
        const i = rows.findIndex(x => x.id === id);
        if (i < 0) return show('-- Faltan datos', 'Indica un ID existente para eliminar.');
        rows.splice(i, 1); show(`DELETE FROM productos WHERE id = ${id};`, '1 fila eliminada. Sin WHERE se borrarían todas las filas.');
      } else show('SELECT * FROM productos;', rows.length + ' filas.');
    });
    show('SELECT * FROM productos;');
  },
  filtro(el) {
    const sql = el.querySelector('.sql'), res = el.querySelector('.res');
    const g = f => el.querySelector(`[data-f=${f}]`).value.trim();
    const up = () => {
      const q = g('q'), max = parseFloat(g('max')), [c, d] = g('ord').split(' ');
      const r = base.filter(x => x.nombre.toLowerCase().includes(q.toLowerCase()) && (isNaN(max) || x.precio <= max))
        .sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (d === 'DESC' ? -1 : 1));
      sql.textContent = 'SELECT * FROM productos\nWHERE nombre LIKE \'%' + q + '%\'' + (isNaN(max) ? '' : '\n  AND precio <= ' + max) + '\nORDER BY ' + c + ' ' + d + ';';
      res.innerHTML = tabla(r);
    };
    el.addEventListener('input', up); up();
  },
  rel(el) {
    const sql = el.querySelector('.sql'), res = el.querySelector('.res');
    const up = () => {
      const id = parseInt(el.querySelector('[data-f=u]').value, 10);
      sql.textContent = `SELECT u.nombre, c.producto, c.total\nFROM usuarios u\nINNER JOIN compras c ON c.usuario_id = u.id\nWHERE u.id = ${id};`;
      res.innerHTML = tabla(compras.filter(c => c.usuario_id === id).map(c => ({ usuario: usuarios.find(u => u.id === id).nombre, producto: c.producto, total: c.total })));
    };
    el.addEventListener('change', up); up();
  },
  form(el) {
    const rows = []; const sql = el.querySelector('.sql'), res = el.querySelector('.res');
    sql.textContent = '-- Completa el formulario y pulsa Enviar';
    el.addEventListener('click', e => {
      if (e.target.dataset.a !== 'enviar') return;
      const v = f => el.querySelector(`[data-f=${f}]`).value.trim();
      const n = v('nombre'), c = v('correo'), m = v('mensaje'), err = [];
      if (n.length < 2) err.push('El nombre debe tener al menos 2 caracteres.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) err.push('El correo no tiene un formato válido.');
      if (m.length < 5) err.push('El mensaje debe tener al menos 5 caracteres.');
      if (err.length) { sql.textContent = '-- Validación fallida: no se ejecuta el INSERT'; res.innerHTML = err.map(x => `<p class="err">${x}</p>`).join('') + tabla(rows); return; }
      rows.push({ id: rows.length + 1, nombre: n, correo: c, mensaje: m });
      sql.textContent = `INSERT INTO contactos (nombre, correo, mensaje)\nVALUES (?, ?, ?);\n-- parámetros enviados: '${n}', '${c}', '${m}'`;
      res.innerHTML = '<p class="msg">Datos válidos: registro guardado.</p>' + tabla(rows);
    });
  }
};

/* Contenido del curso */
const modulos = [
{ n: 1, titulo: 'Introducción y Repaso a las Bases de Datos', resumen: 'Conceptos, SGBD y elementos básicos de una base de datos.',
  intro: 'Antes de escribir una sola consulta es necesario entender qué es una base de datos, por qué las aplicaciones web dependen de ellas y cómo se organiza la información. Este módulo construye esa base.',
  temas: [
  { t: '¿Qué es una base de datos?',
    q: 'Una base de datos es una colección organizada de información almacenada electrónicamente, diseñada para que los datos puedan consultarse, modificarse y protegerse de forma eficiente. Ejemplos cotidianos son la lista de usuarios de una red social, el catálogo de productos de una tienda en línea, las reservas de un hotel o las notas de un colegio. Lo importante no es solo guardar datos, sino estructurarlos para responder preguntas con rapidez, por ejemplo cuántos pedidos se hicieron ayer o qué productos están por agotarse.',
    f: 'Desde 2027 casi toda aplicación será intensiva en datos: la personalización, las recomendaciones y los asistentes de inteligencia artificial dependen de información bien organizada. Un modelo de IA es tan útil como los datos que puede consultar, por eso quien diseña bien sus bases de datos obtiene mejores resultados que quien solo cambia de modelo.',
    code: '-- Lista de usuarios (una base de datos sencilla)\nusuarios: id | nombre | correo\n          1  | Ana    | ana@correo.com\n          2  | Luis   | luis@correo.com' },
  { t: 'Archivos frente a bases de datos',
    q: 'Un archivo plano (CSV, TXT o un JSON suelto) guarda datos sin reglas: dos personas pueden editarlo al mismo tiempo y dañarlo, buscar es lento a medida que crece, y nada impide registros duplicados o incompletos. Una base de datos aporta integridad (reglas que los datos deben cumplir), concurrencia (muchos usuarios a la vez), índices para búsquedas rápidas, transacciones (una operación se completa por entero o no se realiza), copias de seguridad y permisos por usuario.',
    f: 'Con volúmenes de datos crecientes y normativas de privacidad más estrictas, saber quién accede a qué información dejó de ser opcional. Los motores modernos ofrecen cifrado, registros de auditoría y recuperación a un punto exacto en el tiempo, algo que no se logra de forma confiable con archivos sueltos.',
    code: '-- Archivo CSV: nada evita el duplicado\n1,Ana,ana@correo.com\n1,Ana,ana@correo.com\n\n-- Base de datos: las reglas lo impiden\nCREATE TABLE usuarios (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  correo VARCHAR(120) UNIQUE NOT NULL\n);' },
  { t: 'Importancia de las bases de datos en aplicaciones web',
    q: 'Casi todo lo que hace una página dinámica involucra datos: un formulario de registro guarda un usuario nuevo, el login compara credenciales con las almacenadas, un buscador consulta un catálogo, un carrito registra pedidos y un panel administrativo resume ventas. Sin base de datos, la web sería solo contenido estático que no recuerda nada entre una visita y otra.',
    f: 'La web avanza hacia experiencias en tiempo real y altamente personalizadas. Eso exige bases de datos veloces, distribuidas cerca del usuario (computación en el borde) y capaces de buscar por significado mediante vectores, no solo por palabras exactas. Comprender el papel de los datos hoy prepara para esas arquitecturas.' },
  { t: '¿Qué es un Sistema de Gestión de Bases de Datos (SGBD)?',
    q: 'Un SGBD es el software que crea, administra y protege las bases de datos, y que recibe las consultas de las aplicaciones. MySQL es muy extendido en la web y sencillo de aprender; PostgreSQL destaca por su robustez, su cumplimiento del estándar y sus extensiones; SQLite guarda todo en un solo archivo y no necesita servidor, ideal para prototipos, aplicaciones móviles y pruebas.',
    f: 'La tendencia es hacia motores que combinan datos relacionales, documentos JSON y búsqueda vectorial en un mismo sistema, como PostgreSQL con extensiones. Dominar el estándar SQL permite migrar entre motores con poco esfuerzo, una ventaja clave en un mercado que cambia rápido.' },
  { t: 'SGBD locales y en la nube',
    q: 'Un SGBD local se instala en tu computador o en un servidor propio: tienes control total, pero también la responsabilidad de actualizarlo, protegerlo y respaldarlo. Uno en la nube lo ofrece un proveedor como servicio administrado: se crea en minutos, escala según la demanda, hace copias automáticas y cobra por uso. Para aprender se usa uno local (por ejemplo XAMPP); para producción suele preferirse el administrado.',
    f: 'Las bases de datos sin servidor (serverless), que escalan hasta cero y se cobran por consulta, y las distribuidas en varias regiones serán lo habitual. A la vez crecen las exigencias de soberanía de datos, es decir, decidir en qué país se almacena la información. Elegir bien entre local y nube será una decisión técnica, económica y legal.' },
  { t: 'Tablas, campos y registros',
    q: 'Una tabla agrupa datos de un mismo tipo, como usuarios o productos. Los campos (columnas) definen qué información se guarda y de qué tipo: número, texto o fecha. Cada registro (fila) es un elemento concreto, por ejemplo un usuario específico. Una clave primaria identifica cada registro de forma única, y los tipos de dato correctos ahorran espacio y evitan errores.',
    f: 'Un esquema bien definido será aún más valioso: las herramientas de IA que generan consultas o interfaces automáticamente se apoyan en nombres de tablas y campos claros y bien tipados. Un buen diseño hoy se traduce en automatización confiable mañana.',
    code: 'CREATE TABLE productos (\n  id INT PRIMARY KEY AUTO_INCREMENT,   -- clave primaria\n  nombre VARCHAR(100) NOT NULL,        -- campo de texto\n  precio DECIMAL(10,2) NOT NULL,       -- campo numérico\n  creado DATETIME DEFAULT CURRENT_TIMESTAMP\n);' },
  { t: 'Relaciones entre tablas',
    q: 'Las relaciones conectan tablas mediante una clave foránea que apunta a la clave primaria de otra. En la relación uno a muchos, un usuario tiene muchas compras; también un producto pertenece a una categoría. Separar la información evita repetirla: el nombre del usuario se guarda una sola vez y las compras solo guardan su identificador. Con JOIN se unen las tablas al consultar. Prueba el ejemplo seleccionando un usuario.',
    f: 'Las bases relacionales seguirán siendo la columna vertebral de los sistemas que necesitan consistencia, como pagos e inventarios. Además, los modelos de datos relacionales alimentan grafos de conocimiento que dan contexto a los asistentes inteligentes.',
    code: 'CREATE TABLE compras (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  usuario_id INT NOT NULL,\n  total DECIMAL(10,2),\n  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)\n);', w: 'rel' }
  ] },
{ n: 2, titulo: 'Lenguaje SQL para Operaciones CRUD', resumen: 'SQL, INSERT, SELECT, UPDATE, DELETE, WHERE, ORDER BY y LIKE.',
  intro: 'SQL es el idioma común para hablar con las bases de datos relacionales. Aquí aprenderás las cuatro operaciones fundamentales y las consultas básicas, con prácticas que puedes ejecutar en la página.',
  temas: [
  { t: '¿Qué es SQL y para qué sirve?',
    q: 'SQL (Structured Query Language) es el lenguaje estándar para comunicarse con las bases de datos relacionales. Es declarativo: se indica qué datos se quieren y el motor decide cómo obtenerlos. Se organiza en grupos de instrucciones: DDL para definir estructuras (CREATE, ALTER, DROP), DML para manipular datos (INSERT, UPDATE, DELETE), DQL para consultar (SELECT) y DCL para permisos (GRANT, REVOKE).',
    f: 'Los asistentes de IA ya traducen preguntas en lenguaje natural a SQL, y esto se volverá cotidiano. Sin embargo, quien no entiende SQL no puede verificar si la consulta generada es correcta o peligrosa. Saber SQL será la habilidad que permite supervisar a la IA en lugar de depender de ella a ciegas.',
    code: 'CREATE DATABASE tienda;\nUSE tienda;\nSHOW TABLES;' },
  { t: 'Operaciones CRUD',
    q: 'CRUD resume lo que hace casi toda aplicación con los datos: Create (crear) con INSERT INTO, Read (leer) con SELECT, Update (actualizar) con UPDATE y Delete (borrar) con DELETE. Un formulario de registro es un Create, una lista de productos es un Read, editar el perfil es un Update y eliminar una cuenta es un Delete. Practica abajo: observa la sentencia SQL que se genera con cada botón y cómo cambia la tabla.',
    f: 'Los frameworks y las herramientas de bajo código generan pantallas CRUD de forma automática, pero detrás siempre hay SQL. Entender estas cuatro operaciones permite depurar, optimizar y asegurar lo que esas herramientas producen. Además, DELETE y UPDATE sin WHERE son una causa clásica de pérdida de datos.',
    code: 'INSERT INTO productos (nombre, precio) VALUES (\'Teclado\', 120);  -- Create\nSELECT * FROM productos;                                       -- Read\nUPDATE productos SET precio = 99 WHERE id = 1;                 -- Update\nDELETE FROM productos WHERE id = 1;                            -- Delete', w: 'crud' },
  { t: 'Ejemplos simples en MySQL',
    q: 'Los cuatro ejemplos clásicos son insertar un usuario nuevo, mostrar todos los productos, actualizar la contraseña de un usuario y eliminar un producto del catálogo. Un detalle esencial: la contraseña nunca se guarda en texto plano, sino como un hash generado por la aplicación (en PHP con password_hash). El valor que aparece abajo es solo ilustrativo.',
    f: 'La seguridad de credenciales evoluciona hacia el inicio de sesión sin contraseña (passkeys) y la autenticación multifactor. Aun así, entender cómo se almacena y actualiza una credencial seguirá siendo parte del trabajo de quien diseña el acceso a una aplicación.',
    code: '-- 1. Insertar un nuevo usuario\nINSERT INTO usuarios (nombre, correo, clave_hash)\nVALUES (\'Ana\', \'ana@correo.com\', \'$2y$10$hashGeneradoPorLaApp\');\n\n-- 2. Mostrar todos los productos\nSELECT * FROM productos;\n\n-- 3. Actualizar la contraseña de un usuario\nUPDATE usuarios SET clave_hash = \'$2y$10$nuevoHash\' WHERE id = 1;\n\n-- 4. Eliminar un producto del catálogo\nDELETE FROM productos WHERE id = 3;' },
  { t: 'Filtros con WHERE',
    q: 'WHERE restringe las filas que una consulta devuelve o modifica. Admite comparaciones (=, <>, <, >, <=, >=), rangos (BETWEEN), listas (IN) y condiciones combinadas con AND y OR. Es la cláusula que protege tus datos: en un UPDATE o un DELETE, olvidarla afecta a toda la tabla.',
    f: 'A medida que las tablas crecen a millones de filas, un WHERE bien escrito y apoyado en índices marca la diferencia entre una respuesta instantánea y una página lenta. El rendimiento será un criterio de calidad cada vez más visible para usuarios y buscadores.',
    code: 'SELECT * FROM productos WHERE precio <= 100;\nSELECT * FROM productos WHERE categoria = \'Perifericos\' AND precio < 60;\nSELECT * FROM productos WHERE id IN (1, 3);' },
  { t: 'Ordenamiento con ORDER BY',
    q: 'ORDER BY ordena los resultados por uno o varios campos, de forma ascendente (ASC, valor por defecto) o descendente (DESC). Se combina con LIMIT para mostrar solo los primeros resultados, por ejemplo los cinco productos más caros o las últimas noticias publicadas.',
    f: 'La paginación y el orden eficiente son la base de los listados infinitos y los paneles en tiempo real. Con grandes volúmenes, ordenar sin un índice adecuado es costoso, por lo que diseñar pensando en cómo se consultará será una práctica estándar.',
    code: 'SELECT * FROM productos ORDER BY precio DESC;\nSELECT * FROM productos ORDER BY categoria ASC, nombre ASC;\nSELECT * FROM productos ORDER BY precio DESC LIMIT 5;' },
  { t: 'Búsquedas por palabras con LIKE',
    q: 'LIKE busca coincidencias parciales en texto usando comodines: el signo % representa cualquier cantidad de caracteres y el guion bajo representa exactamente uno. Así, LIKE \'%mouse%\' encuentra todo nombre que contenga la palabra mouse, y LIKE \'T%\' los que empiezan por T. Es la base de un buscador sencillo.',
    f: 'LIKE busca coincidencias de letras, no de significado. El futuro apunta a combinar búsqueda por texto con búsqueda semántica mediante vectores, de modo que una persona que escribe portátil también encuentre computador. Conocer LIKE es el primer paso hacia esos buscadores híbridos.',
    code: 'SELECT * FROM productos WHERE nombre LIKE \'%mouse%\';  -- contiene\nSELECT * FROM productos WHERE nombre LIKE \'T%\';        -- empieza por T\nSELECT * FROM productos WHERE nombre LIKE \'%HD\';       -- termina en HD' },
  { t: 'Práctica: WHERE, LIKE y ORDER BY juntos',
    q: 'Las consultas reales combinan varias cláusulas. Escribe una palabra, define un precio máximo y elige el orden: la sentencia SQL se reconstruye en tiempo real y la tabla muestra solo las filas que cumplen todas las condiciones. Observa también que el orden de las cláusulas importa: primero WHERE y después ORDER BY.',
    f: 'Esta lógica es exactamente la que usan los filtros de las tiendas en línea y los paneles de análisis. Saber construirla a mano te permite crear buscadores propios y revisar los que generen las herramientas automáticas.', w: 'filtro' }
  ] },
{ n: 3, titulo: 'Integración de Bases de Datos en Aplicaciones Web', resumen: 'PHP con MySQL, formularios, mostrar datos y buenas prácticas.',
  intro: 'Una base de datos cobra vida cuando la aplicación web se conecta a ella. Aquí verás el recorrido completo: conectar, recibir datos de un formulario, guardarlos, mostrarlos y protegerlos.',
  temas: [
  { t: '¿Cómo se conecta una aplicación web con la base de datos?',
    q: 'El navegador nunca habla directamente con la base de datos. El flujo es: el usuario envía una petición, el servidor ejecuta código (por ejemplo PHP), ese código se conecta al SGBD, ejecuta consultas SQL y con el resultado construye la página HTML que vuelve al navegador. PHP con MySQL es el punto de partida clásico por su sencillez y amplio uso, y con él se entiende el patrón que comparten todas las tecnologías.',
    f: 'Las arquitecturas modernas separan el servidor en una API que entrega datos en formato JSON a interfaces web y móviles. El patrón no cambia: una capa intermedia segura que valida, consulta y responde. Aprenderlo con PHP y MySQL deja una base que se traslada a cualquier otra pila.',
    code: 'Navegador  ->  Servidor PHP  ->  MySQL\n   (petición)   (consulta SQL)   (datos)\nNavegador  <-  HTML generado  <-  resultados' },
  { t: 'Conexión con mysqli_connect()',
    q: 'La función mysqli_connect() abre la conexión con MySQL a partir de cuatro datos: servidor, usuario, contraseña y nombre de la base. Si falla, debe detenerse el script con un mensaje controlado, sin revelar datos sensibles. La conexión se hace una vez por petición y se cierra al terminar.',
    f: 'En entornos de nube las credenciales se entregan mediante variables de entorno o gestores de secretos, y las conexiones se reutilizan en grupos (pools) para soportar mucho tráfico. Practicar desde ahora la separación entre código y credenciales evita malos hábitos.',
    code: '<?php\n$servidor = getenv(\'DB_HOST\');\n$usuario  = getenv(\'DB_USER\');\n$clave    = getenv(\'DB_PASS\');\n$basedatos = getenv(\'DB_NAME\');\n\n$conn = mysqli_connect($servidor, $usuario, $clave, $basedatos);\nif (!$conn) {\n    die(\'No fue posible conectar con la base de datos.\');\n}\nmysqli_set_charset($conn, \'utf8mb4\');' },
  { t: 'Enviar los datos del formulario con POST',
    q: 'El método POST envía los datos de un formulario en el cuerpo de la petición, sin mostrarlos en la dirección. En PHP se leen con el arreglo $_POST. Es el método adecuado para crear o modificar información. Los datos del usuario nunca son de fiar: hay que verificar que existan y que tengan el formato esperado antes de usarlos.',
    f: 'Los formularios modernos validan en el navegador para dar respuesta inmediata, pero la validación definitiva siempre ocurre en el servidor porque la del navegador puede saltarse. Esta regla seguirá vigente sin importar cuánto evolucionen las interfaces.',
    code: '<form action="guardar.php" method="POST">\n  <input type="text" name="nombre" required>\n  <input type="email" name="correo" required>\n  <textarea name="mensaje" required></textarea>\n  <button type="submit">Enviar</button>\n</form>' },
  { t: 'Ejecutar un INSERT con los datos recibidos',
    q: 'Con los datos ya validados se ejecuta un INSERT. La forma correcta usa consultas preparadas: la sentencia se escribe con marcadores (?) y los valores se envían por separado, de modo que un atacante no puede inyectar código SQL. Prueba el formulario simulado: si los datos no son válidos, el INSERT no se ejecuta; si lo son, el registro aparece en la tabla.',
    f: 'La inyección SQL sigue entre las vulnerabilidades más graves y los ataques automatizados con IA buscan formularios mal protegidos las 24 horas. Las consultas preparadas son la defensa básica y obligatoria en cualquier proyecto profesional.',
    code: '<?php\n$nombre  = trim($_POST[\'nombre\'] ?? \'\');\n$correo  = trim($_POST[\'correo\'] ?? \'\');\n$mensaje = trim($_POST[\'mensaje\'] ?? \'\');\n\nif ($nombre === \'\' || !filter_var($correo, FILTER_VALIDATE_EMAIL) || $mensaje === \'\') {\n    die(\'Datos inválidos.\');\n}\n\n$stmt = mysqli_prepare($conn, \'INSERT INTO contactos (nombre, correo, mensaje) VALUES (?, ?, ?)\');\nmysqli_stmt_bind_param($stmt, \'sss\', $nombre, $correo, $mensaje);\nmysqli_stmt_execute($stmt);\necho \'Gracias, tu mensaje fue guardado.\';', w: 'form' },
  { t: 'Mostrar datos en la web con SELECT y bucles',
    q: 'Para mostrar información se ejecuta un SELECT y se recorren los resultados con un bucle: while junto con mysqli_fetch_assoc() lee una fila a la vez, y foreach recorre un arreglo ya cargado. Cada fila se convierte en HTML, como una tarjeta de producto o una fila de tabla. Al imprimir texto proveniente de la base de datos se usa htmlspecialchars() para evitar que se ejecute código malicioso en la página (ataque XSS).',
    f: 'Cada vez más páginas muestran datos actualizados en vivo, mediante consultas asíncronas o transmisión de eventos. El concepto de recorrer resultados y transformarlos en interfaz se mantiene, ya sea con PHP, con plantillas o con componentes de un framework.',
    code: '<?php\n$resultado = mysqli_query($conn, \'SELECT nombre, precio FROM productos ORDER BY nombre\');\n\nwhile ($fila = mysqli_fetch_assoc($resultado)) {\n    echo \'<li>\' . htmlspecialchars($fila[\'nombre\']) . \' - $\' . $fila[\'precio\'] . \'</li>\';\n}\n\n// Alternativa con foreach\n$filas = mysqli_fetch_all($resultado, MYSQLI_ASSOC);\nforeach ($filas as $f) { /* usar $f */ }' },
  { t: 'Otras tecnologías: Python (Flask) y Node.js',
    q: 'El patrón de conexión es el mismo en otros lenguajes. Con Python y Flask se usa un conector como mysql-connector o un ORM como SQLAlchemy; con JavaScript en el servidor (Node.js) se usa el paquete mysql2. Cambia la sintaxis, pero siempre se abre una conexión, se ejecuta una consulta con parámetros y se devuelve el resultado.',
    f: 'Los equipos modernos combinan lenguajes y usan ORM para trabajar con objetos en lugar de SQL manual. Aun así, comprender el SQL que el ORM genera es lo que permite resolver problemas de rendimiento. Saber que el patrón es universal facilita cambiar de tecnología.',
    code: '# Python (Flask) con mysql-connector\nconn = mysql.connector.connect(host=HOST, user=USER, password=PASS, database=DB)\ncur = conn.cursor()\ncur.execute("SELECT nombre FROM productos WHERE precio < %s", (100,))\n\n// Node.js con mysql2\nconst [filas] = await pool.execute(\'SELECT nombre FROM productos WHERE precio < ?\', [100]);' },
  { t: 'Buenas prácticas básicas',
    q: 'Primero: no dejar contraseñas visibles en el código; se guardan en variables de entorno o en un archivo de configuración fuera del repositorio y fuera de la carpeta pública. Segundo: validar siempre los datos antes de guardarlos (tipo, longitud, formato). Además: usar consultas preparadas, guardar claves de usuario con password_hash, dar a la aplicación un usuario de base de datos con los permisos mínimos y mantener copias de seguridad.',
    f: 'Las regulaciones de protección de datos y la ciberseguridad serán requisitos de entrada para cualquier proyecto web. Aplicar desde el primer ejercicio el principio de seguridad por diseño (secretos fuera del código, validación, mínimo privilegio) distingue a un desarrollador profesional.',
    code: '# Archivo .env (nunca se sube a GitHub)\nDB_HOST=localhost\nDB_USER=app_web\nDB_PASS=clave_larga_y_unica\nDB_NAME=tienda\n\n# .gitignore\n.env\n\n// Guardar una clave de forma segura en PHP\n$hash = password_hash($clave, PASSWORD_DEFAULT);\n// Verificarla al iniciar sesión\nif (password_verify($clave, $hash)) { /* acceso permitido */ }' }
  ] }
];

/* Construcción de la página */
const cont = $('#modules');
const total = modulos.reduce((a, m) => a + m.temas.length, 0);
$('#stats').innerHTML = `<div><b>${modulos.length}</b>Módulos</div><div><b>${total}</b>Temas</div><div><b>4</b>Prácticas interactivas</div>`;
modulos.forEach(m => {
  const el = document.createElement('article');
  el.className = 'module';
  el.innerHTML = `<button class="mod-btn" type="button" aria-expanded="false"><span class="n">${m.n}</span><span>Módulo ${m.n}: ${m.titulo}<small>${m.temas.length} temas. ${m.resumen}</small></span><span class="arrow">&#9662;</span></button>
  <div class="body"><div class="in"><div class="pad"><p class="intro">${m.intro}</p>${m.temas.map((t, i) => `
    <div class="topic" data-k="${esc((t.t + ' ' + t.q + ' ' + (t.code || '')).toLowerCase())}">
      <button class="t-btn" type="button"><span class="i">${m.n}.${i + 1}</span>${t.t}</button>
      <div class="body"><div class="in"><div class="t-in">
        <h4>Qué es</h4><p>${t.q}</p>
        <div class="future"><h4>Por qué es importante a futuro (2027 en adelante)</h4><p>${t.f}</p></div>
        ${t.w ? UI[t.w] : ''}
        ${t.code ? `<h4>Ejemplo de código</h4><pre><button class="copy" type="button">Copiar</button><code>${esc(t.code)}</code></pre>` : ''}
      </div></div></div>
    </div>`).join('')}</div></div></div>`;
  cont.appendChild(el);
});
document.querySelectorAll('.w').forEach(w => {
  const key = Object.keys(UI).find(k => UI[k].includes(w.querySelector('.ttl').textContent));
  if (key) WIDGETS[key](w);
});

/* Interacción */
cont.addEventListener('click', e => {
  const c = e.target.closest('.copy');
  if (c) { navigator.clipboard?.writeText(c.nextElementSibling.textContent); c.textContent = 'Copiado'; setTimeout(() => c.textContent = 'Copiar', 1500); return; }
  const t = e.target.closest('.t-btn'), m = e.target.closest('.mod-btn');
  if (t) t.parentElement.classList.toggle('open');
  else if (m) { const o = m.parentElement.classList.toggle('open'); m.setAttribute('aria-expanded', o); }
});
$('#expandAll').onclick = () => document.querySelectorAll('.module,.topic').forEach(b => b.classList.add('open'));
$('#collapseAll').onclick = () => document.querySelectorAll('.module,.topic').forEach(b => b.classList.remove('open'));
$('#search').addEventListener('input', e => {
  const q = e.target.value.toLowerCase().trim(); let hits = 0;
  document.querySelectorAll('.topic').forEach(t => { const ok = !q || t.dataset.k.includes(q); t.hidden = !ok; if (ok) hits++; });
  document.querySelectorAll('.module').forEach(m => {
    const vis = [...m.querySelectorAll('.topic')].some(t => !t.hidden);
    m.hidden = !vis;
    if (q && vis) m.classList.add('open');
  });
  $('#empty').hidden = hits > 0;
});
const themeBtn = $('#themeBtn');
themeBtn.onclick = () => {
  const d = document.documentElement, oscuro = d.dataset.theme === 'dark';
  d.dataset.theme = oscuro ? '' : 'dark';
  themeBtn.textContent = oscuro ? 'Modo oscuro' : 'Modo claro';
};
const topBtn = $('#topBtn');
addEventListener('scroll', () => {
  const h = document.documentElement;
  $('#progress').style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
  topBtn.classList.toggle('show', h.scrollTop > 400);
});
topBtn.onclick = () => scrollTo({ top: 0 });
