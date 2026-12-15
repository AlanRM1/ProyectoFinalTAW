import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { EntityManager } from 'typeorm';
import { Categoria } from '../categorias/entities/categoria.entity.js';
import { NombreRol, TipoDocumento, TipoMovimientoInventario } from '../common/enums.js';
import { NivelFortaleza, evaluarFortaleza } from '../common/utils/fortaleza-password.js';
import { Empleado } from '../empleados/entities/empleado.entity.js';
import { MovimientoInventario } from '../inventario/entities/movimiento-inventario.entity.js';
import { Persona } from '../personas/entities/persona.entity.js';
import { Producto } from '../productos/entities/producto.entity.js';
import { Rol } from '../roles/entities/rol.entity.js';
import { TipoServicio } from '../servicios/entities/tipo-servicio.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import dataSource from './data-source.js';

interface DatosUsuario {
  ci: string;
  complemento: string;
  nombre: string;
  cargo: string;
  email: string;
  password: string;
  rol: NombreRol;
}

async function sembrarRoles(m: EntityManager) {
  const descripciones: Record<NombreRol, string> = {
    [NombreRol.ADMIN]: 'Acceso total al sistema',
    [NombreRol.VENDEDOR]: 'Ventas, servicios y consulta de inventario',
  };
  for (const nombre of Object.values(NombreRol)) {
    const existe = await m.findOneBy(Rol, { nombre });
    if (!existe) {
      await m.save(m.create(Rol, { nombre, descripcion: descripciones[nombre] }));
      console.log(`  + rol ${nombre}`);
    }
  }
}

async function sembrarUsuario(m: EntityManager, d: DatosUsuario) {
  const email = d.email.toLowerCase();
  const existente = await m.createQueryBuilder(Usuario, 'u')
    .withDeleted()
    .leftJoinAndSelect('u.empleado', 'e')
    .leftJoinAndSelect('e.persona', 'p')
    .where('u.email = :email', { email })
    .getOne();
  if (existente) {
    const empleado = existente.empleado;
    const persona = empleado?.persona;
    if (!existente.deletedAt && empleado && !empleado.deletedAt && persona && !persona.deletedAt) {
      if (persona.nombreRazonSocial !== d.nombre || persona.email !== email) {
        persona.nombreRazonSocial = d.nombre;
        persona.email = email;
        await m.save(persona);
      }
      if (empleado.cargo !== d.cargo) {
        empleado.cargo = d.cargo;
        await m.save(empleado);
      }
    }
    console.log(`  = usuario ${email} ya existe`);
    return;
  }

  let persona = await m.findOne(Persona, {
    where: { tipoDocumento: TipoDocumento.CI, numeroDocumento: d.ci, complemento: d.complemento },
    withDeleted: true,
  });
  if (!persona) {
    persona = await m.save(
      m.create(Persona, {
        tipoDocumento: TipoDocumento.CI,
        numeroDocumento: d.ci,
        complemento: d.complemento,
        nombreRazonSocial: d.nombre,
        email,
      }),
    );
  }

  let empleado = await m.findOne(Empleado, { where: { persona: { id: persona.id } }, withDeleted: true });
  if (!empleado) {
    empleado = await m.save(
      m.create(Empleado, {
        persona,
        cargo: d.cargo,
        fechaIngreso: new Date().toISOString().slice(0, 10),
      }),
    );
  }

  const rol = await m.findOneByOrFail(Rol, { nombre: d.rol });
  await m.save(
    m.create(Usuario, {
      empleado,
      rol,
      email,
      passwordHash: await bcrypt.hash(d.password, 10),
    }),
  );
  console.log(`  + usuario ${email} (${d.rol})`);
}

async function sembrarCatalogos(m: EntityManager) {
  for (const nombre of ['Papelería', 'Útiles escolares', 'Tintas y tóner', 'Otros']) {
    if (!(await m.findOneBy(Categoria, { nombre }))) {
      await m.save(m.create(Categoria, { nombre }));
      console.log(`  + categoría ${nombre}`);
    }
  }
  // Precios de ejemplo en Bs; ajustalos a tu negocio.
  const servicios = [
    { nombre: 'Impresión B/N', precioBase: 0.5 },
    { nombre: 'Impresión a color', precioBase: 2 },
    { nombre: 'Ampliación', precioBase: 3 },
    { nombre: 'Diapositivas', precioBase: 15 },
    { nombre: 'Elaboración de documentos', precioBase: 10 },
  ];
  for (const s of servicios) {
    if (!(await m.findOneBy(TipoServicio, { nombre: s.nombre }))) {
      await m.save(m.create(TipoServicio, s));
      console.log(`  + servicio ${s.nombre}`);
    }
  }
}

async function sembrarPersonasDemo(m: EntityManager) {
  const clientes = [
    { ci: '99000001', nombre: 'Cliente de prueba 1', email: 'cliente1@bingo.local', telefono: '70000001' },
    { ci: '99000002', nombre: 'Cliente de prueba 2', email: 'cliente2@bingo.local', telefono: '70000002' },
    { ci: '99000003', nombre: 'Cliente de prueba 3', email: 'cliente3@bingo.local', telefono: '70000003' },
  ];
  for (const cliente of clientes) {
    const existe = await m.findOne(Persona, {
      where: { tipoDocumento: TipoDocumento.CI, numeroDocumento: cliente.ci, complemento: '' },
      withDeleted: true,
    });
    if (!existe) {
      await m.save(m.create(Persona, {
        tipoDocumento: TipoDocumento.CI,
        numeroDocumento: cliente.ci,
        complemento: '',
        nombreRazonSocial: cliente.nombre,
        email: cliente.email,
        telefono: cliente.telefono,
      }));
      console.log(`  + cliente ${cliente.nombre}`);
    }
  }
}

async function sembrarProductosDemo(m: EntityManager, usuarioId: number) {
  const productos = [
    { codigo: 'DEMO-CUAD-001', nombre: 'Cuaderno universitario', categoria: 'Útiles escolares', descripcion: 'Cuaderno de 100 hojas para pruebas.', costoCompra: 8, precioVenta: 12, stockInicial: 24, stockMinimo: 5 },
    { codigo: 'DEMO-LAP-001', nombre: 'Lápiz HB', categoria: 'Útiles escolares', descripcion: 'Lápiz de grafito HB para pruebas.', costoCompra: 1.2, precioVenta: 2, stockInicial: 60, stockMinimo: 10 },
    { codigo: 'DEMO-RES-001', nombre: 'Resaltador amarillo', categoria: 'Útiles escolares', descripcion: 'Resaltador fluorescente para pruebas.', costoCompra: 3, precioVenta: 5, stockInicial: 18, stockMinimo: 4 },
    { codigo: 'DEMO-TIN-001', nombre: 'Tinta negra', categoria: 'Tintas y tóner', descripcion: 'Botella de tinta negra para impresora.', costoCompra: 35, precioVenta: 48, stockInicial: 8, stockMinimo: 2 },
    { codigo: 'DEMO-FOL-001', nombre: 'Resma de papel carta', categoria: 'Papelería', descripcion: 'Resma de 500 hojas tamaño carta.', costoCompra: 30, precioVenta: 42, stockInicial: 12, stockMinimo: 3 },
  ];
  for (const d of productos) {
    const existe = await m.findOne(Producto, { where: { codigo: d.codigo }, withDeleted: true });
    if (existe) {
      console.log(`  = producto ${d.codigo} ya existe`);
      continue;
    }
    const categoria = await m.findOneByOrFail(Categoria, { nombre: d.categoria });
    const { stockInicial, ...datos } = d;
    const producto = await m.save(m.create(Producto, { ...datos, categoria, stockActual: 0 }));
    await m.update(Producto, producto.id, { stockActual: stockInicial });
    await m.save(m.create(MovimientoInventario, {
      producto,
      tipo: TipoMovimientoInventario.ENTRADA,
      cantidad: stockInicial,
      motivo: 'Stock inicial de demostración',
      usuario: { id: usuarioId } as Usuario,
    }));
    console.log(`  + producto ${d.codigo} (stock ${stockInicial})`);
  }
}

async function main() {
  await dataSource.initialize();
  if (process.env.DB_SYNC === 'true') await dataSource.synchronize();

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@papeleria.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const vendedorPassword = process.env.SEED_VENDEDOR_PASSWORD;
  const segundoVendedorPassword = process.env.SEED_SEGUNDO_VENDEDOR_PASSWORD ?? vendedorPassword;
  if (!adminPassword || !vendedorPassword || !segundoVendedorPassword) {
    throw new Error('Define las contraseñas SEED_ADMIN_PASSWORD y SEED_VENDEDOR_PASSWORD en el archivo .env');
  }
  for (const [variable, clave] of [
    ['SEED_ADMIN_PASSWORD', adminPassword],
    ['SEED_VENDEDOR_PASSWORD', vendedorPassword],
    ['SEED_SEGUNDO_VENDEDOR_PASSWORD', segundoVendedorPassword],
  ]) {
    if (evaluarFortaleza(clave).nivel === NivelFortaleza.DEBIL) {
      throw new Error(
        `${variable} es una contraseña débil. Si tiene el simbolo #, escribela entre comillas en el .env: ${variable}="Clave#2026"`,
      );
    }
  }

  console.log('Sembrando datos iniciales...');
  await dataSource.transaction(async (m) => {
    await sembrarRoles(m);
    await sembrarUsuario(m, {
      ci: '1000001', complemento: '', nombre: 'Alan',
      cargo: 'Administrador', email: adminEmail, password: adminPassword, rol: NombreRol.ADMIN,
    });
    await sembrarUsuario(m, {
      ci: '1000004', complemento: '', nombre: 'PrimerVendedor',
      cargo: 'Vendedor', email: process.env.SEED_VENDEDOR_EMAIL ?? 'vendedor@papeleria.com',
      password: vendedorPassword, rol: NombreRol.VENDEDOR,
    });
    await sembrarUsuario(m, {
      ci: '1000003', complemento: '', nombre: 'SegundoVendedor',
      cargo: 'Vendedor', email: process.env.SEED_SEGUNDO_VENDEDOR_EMAIL ?? 'segundovendedor@bingo.local',
      password: segundoVendedorPassword, rol: NombreRol.VENDEDOR,
    });
    await sembrarCatalogos(m);
    await sembrarPersonasDemo(m);
    const admin = await m.findOneByOrFail(Usuario, { email: adminEmail.toLowerCase() });
    await sembrarProductosDemo(m, admin.id);
  });
  console.log('Seed terminado.');
}

main()
  .catch((e) => {
    console.error('Error en el seed:', e.message);
    process.exitCode = 1;
  })
  .finally(() => dataSource.destroy());
