import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;

  // Repositorio simulado: las pruebas unitarias no usan la base de datos real
  const repo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    merge: jest.fn(),
    remove: jest.fn(),
  };

  const id = '6f1c2a4e-9b1d-4a39-8f5e-2d7c1b3a4e5f';
  const dto: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1720856433',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
  };
  const persona = { id_persona: id, estado: true, ...dto } as Persona;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('U01: create guarda una persona', async () => {
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    const resultado = await service.create(dto);

    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual(persona);
  });

  it('U02: findAll lista las personas', async () => {
    repo.find.mockResolvedValue([persona]);

    const resultado = await service.findAll();

    expect(resultado).toHaveLength(1);
  });

  it('U03: findOne devuelve la persona por UUID', async () => {
    repo.findOneBy.mockResolvedValue(persona);

    const resultado = await service.findOne(id);

    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(resultado).toEqual(persona);
  });

  it('U04: findOne lanza NotFoundException si no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('U05: update modifica el telefono', async () => {
    const actualizada = { ...persona, telefono: '0989898980' };
    repo.findOneBy.mockResolvedValue({ ...persona });
    repo.save.mockResolvedValue(actualizada);

    const resultado = await service.update(id, { telefono: '0989898980' });

    expect(repo.merge).toHaveBeenCalled();
    expect(resultado.telefono).toBe('0989898980');
  });

  it('U06: remove elimina la persona', async () => {
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    const resultado = await service.remove(id);

    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado.mensaje).toContain(id);
  });
});
