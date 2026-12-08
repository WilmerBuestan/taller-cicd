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
import { RolService } from './rol.service';
import { Rol } from './entities/rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';

describe('RolService - Integracion', () => {
  let modulo: TestingModule;
  let service: RolService;
  let repo: Repository<Rol>;

  // Datos de prueba
  const ejemplo = (): CreateRolDto => ({
    nombre: 'Bibliotecario',
    descripcion: 'Gestiona prestamos',
    estado: true,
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
          entities: [Rol],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Rol]),
      ],
      providers: [RolService],
    }).compile();

    service = modulo.get<RolService>(RolService);
    repo = modulo.get<Repository<Rol>>(getRepositoryToken(Rol));
  }, 30000);

  // Limpiar la tabla antes de cada caso
  beforeEach(async () => {
    await repo.clear();
  });

  // Cerrar la conexion
  afterAll(async () => {
    if (modulo) {
      await modulo.close();
    }
  });

  // I03: Escenario positivo
  it('I03: guarda rol en PostgreSQL', async () => {
    const dto = ejemplo();
    const resultado = await service.create(dto);
    const guardado = await repo.findOneBy({ id_rol: resultado.id_rol });

    expect(resultado.id_rol).toBeDefined();
    expect(guardado).not.toBeNull();
    expect(guardado).toMatchObject(dto);
    expect(await repo.count()).toBe(1);
  });

  // I04: Escenario negativo
  it('I04: error por nombre de rol duplicado', async () => {
    const dto = ejemplo();

    await service.create(dto);

    await expect(
      service.create({ ...dto, descripcion: 'Otra descripcion' }),
    ).rejects.toMatchObject({
      driverError: {
        code: '23505',
      },
    });

    expect(await repo.count()).toBe(1);
  });
});
