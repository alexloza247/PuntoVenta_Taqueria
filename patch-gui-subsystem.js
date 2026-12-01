/* Parchea un exe de Windows para que arranque SIN ventana de consola.
 * Cambia el campo Subsystem del encabezado PE de 3 (consola) a 2 (GUI).
 * Uso: node patch-gui-subsystem.js <exe>
 * Seguro: verifica el valor actual antes de tocar nada; si no es 3, aborta.
 */
'use strict';
const fs = require('fs');

const file = process.argv[2];
if (!file) { console.error('Uso: node patch-gui-subsystem.js <exe>'); process.exit(1); }

const buf = fs.readFileSync(file);

// Cabecera DOS: "MZ" y e_lfanew en 0x3C
if (buf[0] !== 0x4d || buf[1] !== 0x5a) { console.error('No es un PE (sin MZ)'); process.exit(1); }
const eLfanew = buf.readUInt32LE(0x3c);

// Firma PE
if (buf.toString('ascii', eLfanew, eLfanew + 4) !== 'PE\0\0') { console.error('Sin firma PE'); process.exit(1); }

// Optional header empieza tras la firma (4) + cabecera COFF (20)
const optOff = eLfanew + 24;
const magic = buf.readUInt16LE(optOff);
if (magic !== 0x20b && magic !== 0x10b) { console.error('Magic de optional header inesperado: 0x' + magic.toString(16)); process.exit(1); }

// Subsystem está en el offset 68 del optional header (PE32 y PE32+)
const subOff = optOff + 68;
const before = buf.readUInt16LE(subOff);
console.log('Subsystem actual:', before, before === 3 ? '(consola)' : before === 2 ? '(GUI)' : '(otro)');
if (before === 2) { console.log('Ya es GUI, nada que hacer.'); process.exit(0); }
if (before !== 3) { console.error('Subsystem inesperado (' + before + '), aborto sin tocar el archivo.'); process.exit(1); }

buf.writeUInt16LE(2, subOff);
fs.writeFileSync(file, buf);

const after = fs.readFileSync(file).readUInt16LE(subOff);
console.log('Subsystem nuevo:', after, '(GUI, sin ventana de consola)');
if (after !== 2) { console.error('ERROR: no se pudo aplicar el parche.'); process.exit(1); }
console.log('Parche aplicado OK en', file);
