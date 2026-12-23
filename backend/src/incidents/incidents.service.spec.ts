import { NotFoundException } from '@nestjs/common';
import { IncidentsService } from './incidents.service';

describe('IncidentsService development mode',()=>{
  const realtime={publish:jest.fn()};
  const prisma={} as any;
  const service=new IncidentsService(prisma,realtime as any);

  beforeAll(()=>{delete process.env.CITY_DATA_MODE});

  it('lists seeded incidents',async()=>{
    const result=await service.list(1,20);
    expect(result.data.length).toBeGreaterThan(0);
    expect(result.meta.total).toBe(result.data.length);
  });

  it('returns nearby incidents',async()=>{
    const result=await service.nearby(36.8065,10.1815);
    expect(result.length).toBeGreaterThan(0);
  });

  it('throws for unknown incidents',async()=>{
    await expect(service.get('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
