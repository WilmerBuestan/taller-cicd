import { randomUUID } from 'node:crypto';
import {
  describe,
  beforeAll,
  beforeEach,
  afterAll,
  it,
  expect,
} from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Persona } from '../persona/entities/persona.entity';
import { Usuario } from './entities/usuario.entity';
import { verificarPassword } from './password.util';
import { UsuarioService } from './usuario.service';

describe('UsuarioService - Integracion', () => {
  let modulo: TestingModule;
  let service: UsuarioService;
  let repo: Repository<Usuario>;
  let personaRepo: Repository<Persona>;

  // Cada usuario necesita su propia persona
  const crearPersona = (identificacion: string) =>
    personaRepo.save({
      nombres: 'Ana',
      apellidos: 'Perez',
      identificacion,
      correo: 'ana@example.com',
    });

  // Configuracion del entorno de pruebas
  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;

    if (!password) {
      throw new Error('Falta DB_TEST_PASSWORD');
    }

    modulo = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: '127.0.0.1',
          port: 5435,
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          entities: [Usuario, Persona],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Usuario, Persona]),
      ],
      providers: [UsuarioService],
    }).compile();

    service = modulo.get<UsuarioService>(UsuarioService);
    repo = modulo.get<Repository<Usuario>>(getRepositoryToken(Usuario));
    personaRepo = modulo.get<Repository<Persona>>(getRepositoryToken(Persona));
  }, 30000);

  // Limpiar las tablas antes de cada caso
  beforeEach(async () => {
    await repo.clear();
    await personaRepo.clear();
  });

  // Cerrar la conexion
  afterAll(async () => {
    if (modulo) {
      await modulo.close();
    }
  });

  // I05: Escenario positivo
  it('I05: guarda usuario en PostgreSQL con la contrasena cifrada', async () => {
    const persona = await crearPersona('1712345678');
    const password = randomUUID();

    const resultado = await service.create({
      id_persona: persona.id_persona,
      username: 'aperez',
      password,
    });

    const guardado = await repo.findOneOrFail({
      where: { id_usuario: resultado.id_usuario },
      select: { id_usuario: true, username: true, password_hash: true },
    });
    expect(guardado.username).toBe('aperez');
    expect(await verificarPassword(password, guardado.password_hash)).toBe(
      true,
    );
    expect(resultado.password_hash).toBeUndefined();
    expect(await repo.count()).toBe(1);
  });

  // I06: Escenario negativo
  it('I06: error por username duplicado', async () => {
    const ana = await crearPersona('1712345678');
    const maria = await crearPersona('1787654321');
    const password = randomUUID();

    await service.create({
      id_persona: ana.id_persona,
      username: 'aperez',
      password,
    });

    await expect(
      service.create({
        id_persona: maria.id_persona,
        username: 'aperez',
        password,
      }),
    ).rejects.toMatchObject({
      driverError: {
        code: '23505',
      },
    });

    expect(await repo.count()).toBe(1);
  });
});
