import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { EntityManager } from 'typeorm';
import { Categoria } from '../categorias/entities/categoria.entity.js';
import { NombreRol, TipoDocumento } from '../common/enums.js';
import { NivelFortaleza, evaluarFortaleza } from '../common/utils/fortaleza-password.js';
import { Empleado } from '../empleados/entities/empleado.entity.js';
import { Persona } from '../personas/entities/persona.entity.js';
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
  if (await m.findOne(Usuario, { where: { email }, withDeleted: true })) {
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

async function main() {
  await dataSource.initialize();
  if (process.env.DB_SYNC === 'true') await dataSource.synchronize();

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@papeleria.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const vendedorPassword = process.env.SEED_VENDEDOR_PASSWORD;
  if (!adminPassword || !vendedorPassword) {
    throw new Error('Define SEED_ADMIN_PASSWORD y SEED_VENDEDOR_PASSWORD en el archivo .env');
  }
  for (const [variable, clave] of [
    ['SEED_ADMIN_PASSWORD', adminPassword],
    ['SEED_VENDEDOR_PASSWORD', vendedorPassword],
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
      ci: '1000001', complemento: '', nombre: 'Administrador del Sistema',
      cargo: 'Administrador', email: adminEmail, password: adminPassword, rol: NombreRol.ADMIN,
    });
    await sembrarUsuario(m, {
      ci: '1000002', complemento: '', nombre: 'Vendedor de Prueba',
      cargo: 'Vendedor', email: process.env.SEED_VENDEDOR_EMAIL ?? 'vendedor@papeleria.com',
      password: vendedorPassword, rol: NombreRol.VENDEDOR,
    });
    await sembrarCatalogos(m);
  });
  console.log('Seed terminado.');
}

main()
  .catch((e) => {
    console.error('Error en el seed:', e.message);
    process.exitCode = 1;
  })
  .finally(() => dataSource.destroy());
