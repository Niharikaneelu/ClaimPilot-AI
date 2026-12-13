from importlib import import_module
from pkgutil import iter_modules
from backend.app import models
from backend.app.core.database import Base, engine
from backend.app.services import kafka_producer as kafka_producer
from backend.app.data.init_mongodb import initialize_mongodb

if __name__ == "__main__":
    for module in iter_modules(models.__path__):
        import_module(f"backend.app.models.{module.name}")
    Base.metadata.create_all(engine)
    initialize_mongodb()
