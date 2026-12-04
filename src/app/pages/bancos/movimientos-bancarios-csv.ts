import { NuevoMovimientoBanco } from './bancos.service';

interface RegistroCsv {
  linea: number;
  campos: string[];
}

const limpiar = (value: string) => value.trim().replace(/^'+|'+$/g, '').trim();

function leerRegistros(texto: string): RegistroCsv[] {
  const filas: RegistroCsv[] = [];
  let campos: string[] = [];
  let campo = '';
  let entreComillas = false;
  let linea = 1;
  let inicio = 1;

  texto = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

  for (let i = 0; i < texto.length; i++) {
    const caracter = texto[i];
    if (caracter === '"') {
      if (entreComillas && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (entreComillas || !campo.trim()) {
        entreComillas = !entreComillas;
      } else {
        campo += caracter;
      }
    } else if (!entreComillas && (caracter === ',' || caracter === '\n')) {
      campos.push(limpiar(campo));
      campo = '';
      if (caracter === '\n') {
        if (campos.some(Boolean)) {
          filas.push({ linea: inicio, campos });
        }
        campos = [];
        inicio = linea + 1;
      }
    } else {
      campo += caracter;
    }
    if (caracter === '\n') {
      linea++;
    }
  }
  if (entreComillas) {
    throw new Error('Hay un campo sin cerrar en la línea ' + inicio + '.');
  }
  campos.push(limpiar(campo));
  if (campos.some(Boolean)) {
    filas.push({ linea: inicio, campos });
  }
  return filas;
}

function normalizarFecha(valor: string): string | null {
  const compacta = /^(\d{2})(\d{2})(\d{4})$/.exec(valor);
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(valor);
  const separada = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(valor);
  const partes = compacta ? [compacta[3], compacta[2], compacta[1]] : iso?.slice(1);
  if (!partes && !separada) {
    return null;
  }

  // Razor interpreta las fechas separadas con la cultura invariante.
  const [anio, mes, dia] = (partes ?? [separada[3], separada[1], separada[2]]).map(Number);
  const fecha = new Date(0);
  fecha.setUTCFullYear(anio, mes - 1, dia);
  if (anio < 1 || fecha.getUTCFullYear() !== anio || fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia) {
    return null;
  }
  return fecha.toISOString().slice(0, 10);
}

function normalizarImporte(valor: string): string | null {
  const limpio = valor.replace(/[$,]/g, '').trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(limpio)) {
    return null;
  }

  // Redondear como decimal sin convertir toda la cantidad a punto flotante.
  const [entero, fraccion = ''] = limpio.replace(/^[+-]/, '').split('.');
  const centavos = fraccion.padEnd(3, '0');
  let cantidad = (entero || '0').replace(/^0+(?=\d)/, '') + centavos.slice(0, 2);
  if (Number(centavos[2]) >= 5) {
    let i = cantidad.length - 1;
    while (i >= 0 && cantidad[i] === '9') {
      i--;
    }
    cantidad = (i < 0 ? '1' : cantidad.slice(0, i) + String(Number(cantidad[i]) + 1))
      + '0'.repeat(cantidad.length - i - 1);
  }
  const signo = limpio.startsWith('-') && /[1-9]/.test(cantidad) ? '-' : '';
  const decimales = cantidad.slice(-2).replace(/0+$/, '');
  return signo + cantidad.slice(0, -2) + (decimales ? '.' + decimales : '');
}

export function prepararMovimientosCsv(texto: string, usuario: string) {
  const [encabezados, ...filas] = leerRegistros(texto);
  if (!encabezados || !filas.length) {
    throw new Error('El CSV no contiene movimientos.');
  }
  const nombres = encabezados.campos.map(campo =>
    campo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
  );
  const requeridos = ['Cuenta', 'Fecha', 'Descripcion', 'Importe', 'Cargo/Abono'];
  const faltantes = requeridos.filter(nombre => !nombres.includes(nombre.toLowerCase()));
  if (faltantes.length) {
    throw new Error('Faltan columnas requeridas: ' + faltantes.join(', ') + '.');
  }
  if (new Set(nombres.filter(Boolean)).size !== nombres.filter(Boolean).length) {
    throw new Error('El CSV tiene encabezados duplicados.');
  }

  const movimientos: { linea: number; datos: NuevoMovimientoBanco }[] = [];
  const errores: string[] = [];
  for (const fila of filas) {
    const valor = (nombre: string) => fila.campos[nombres.indexOf(nombre)] ?? '';
    const cuenta = valor('cuenta');
    const cargo = valor('cargo/abono');
    const fecha = normalizarFecha(valor('fecha'));
    const importe = normalizarImporte(valor('importe'));
    if (!cuenta || !cargo || !fecha || importe === null) {
      errores.push('Línea ' + fila.linea + ': revisa la cuenta, fecha, importe y cargo/abono.');
      continue;
    }
    movimientos.push({
      linea: fila.linea,
      datos: {
        Cuenta: cuenta,
        FechaMovimiento: fecha,
        Importe: importe,
        Cargo: cargo,
        Descripcion: valor('descripcion'),
        Referencia: valor('referencia'),
        Concepto: valor('concept'),
        ClabeBeneficiario: valor('clabe beneficiario'),
        Usuario: usuario,
      },
    });
  }
  return { leidos: filas.length, movimientos, errores };
}
