# Avisos de notas por correo (opcional, gratis)

Cuando un alumno corrige un examen, la nota llega al panel docente (solapa **Notas**). Con este script también te llega **un correo**.

Funciona así: un script de Google (Apps Script) que vive en **tu** cuenta mira las notas en Firestore cada 10 minutos y te manda un solo correo con las nuevas. No hay que cambiar de plan de Firebase, no se toca la app y no hay ninguna dirección pública a la que alguien pueda mandar datos.

## Instalación (una sola vez, 10 minutos)

La cuenta de Google que lo instale tiene que ser **propietaria del proyecto de Firebase**.

1. Entrá a [script.google.com](https://script.google.com) → **Nuevo proyecto**.
2. Borrá lo que viene y pegá el contenido de `scripts/apps-script/notificar-notas.gs`.
3. En **Configuración del proyecto** (la rueda), activá **Mostrar el archivo de manifiesto «appsscript.json»**. Volvé al editor, abrí `appsscript.json` y pegá el contenido de `scripts/apps-script/appsscript.json`.
4. En **Configuración del proyecto → Proyecto de Google Cloud Platform (GCP) → Cambiar proyecto**, pegá el **número** del proyecto de Firebase (en `src/firebase/config.js` es el `messagingSenderId`: `595177017637`). *Este cambio no se puede deshacer, pero no afecta a nada más.*
5. En el editor, elegí la función **`instalar`** y tocá **Ejecutar**. Google va a pedir permisos (leer Firestore, enviar correo): aceptalos. Crea el aviso cada 10 minutos y toma como punto de partida «ahora», así que **no te manda las notas viejas**.
6. Elegí **`enviarPrueba`** y ejecutá: te tiene que llegar un correo.

Si querés que los avisos lleguen a otro correo, escribilo en `DESTINO` (al principio del script).

## Cómo comprobar que anda

Hacé que un alumno de prueba corrija un examen (o esperá a uno real). En 10 minutos como máximo llega «Nueva nota en Matemática».

Si no llega, en el editor abrí **Ejecuciones** (el reloj): ahí figura el error. Los más comunes son «Firestore 403» (la cuenta no es propietaria del proyecto o falta el paso 4) y «Cloud Firestore API has not been used» (activala en la consola de Google Cloud, en *APIs y servicios*).

## Lo que conviene saber

- Avisa solo la **primera corrección** de cada examen, igual que el panel.
- Cada correo junta todas las notas nuevas desde el anterior (hasta 40; si hay más, te manda al panel).
- Gmail limita los envíos diarios de las cuentas comunes. Con un correo cada 10 minutos como máximo, no se llega.
- Para dejar de recibirlos: en el editor, **Activadores** (el reloj de la izquierda) y borrá el de `revisarNotas`.
- Los nombres y las notas pasan por tu cuenta de Google, no por un servicio de terceros.
- **Se probó solo con datos simulados**, no contra Firestore real: hacé primero el paso 6 y una nota de prueba.
