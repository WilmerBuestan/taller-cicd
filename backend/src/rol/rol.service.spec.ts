import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolService } from './rol.service';
import { Rol } from './entities/rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';

describe('RolService', () => {
  let service: RolService;

  // Repositorio simulado: las pruebas unitarias no usan la base de datos real
  const repo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    merge: jest.fn(),
    remove: jest.fn(),
  };

  const id = '3b8e5d1a-7c42-4f6b-9a10-5e2f8c7d6b41';
  const dto: CreateRolDto = {
    nombre: 'Bibliotecario',
    descripcion: 'Gestiona prestamos',
  };
  const rol = { id_rol: id, estado: true, ...dto } as Rol;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('U01: create guarda un rol', async () => {
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    const resultado = await service.create(dto);

    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual(rol);
  });

  it('U02: findAll lista los roles', async () => {
    repo.find.mockResolvedValue([rol]);

    const resultado = await service.findAll();

    expect(resultado).toEqual([rol]);
  });

  it('U03: findOne devuelve el rol por UUID', async () => {
    repo.findOneBy.mockResolvedValue(rol);

    const resultado = await service.findOne(id);

    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(resultado).toEqual(rol);
  });

  it('U04: findOne lanza NotFoundException si no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(id)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('U05: update modifica la descripcion', async () => {
    const existente = { ...rol };
    const cambios = { descripcion: 'Administra el catalogo' };
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockResolvedValue({ ...rol, ...cambios });

    const resultado = await service.update(id, cambios);

    expect(repo.merge).toHaveBeenCalledWith(existente, cambios);
    expect(repo.save).toHaveBeenCalledWith(existente);
    expect(resultado.descripcion).toBe(cambios.descripcion);
  });

  it('U06: remove elimina el rol', async () => {
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    const resultado = await service.remove(id);

    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(resultado.mensaje).toContain(id);
  });
});
