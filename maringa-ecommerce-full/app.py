
import os
from datetime import datetime,date
from functools import wraps
from flask import Flask,render_template,request,jsonify,redirect,url_for,flash
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager,UserMixin,login_user,logout_user,login_required,current_user
from flask_socketio import SocketIO,join_room
from werkzeug.security import generate_password_hash,check_password_hash
from dotenv import load_dotenv
load_dotenv()
app=Flask(__name__);app.config["SECRET_KEY"]=os.getenv("SECRET_KEY","dev-only-change-me")
url=os.getenv("DATABASE_URL","")
if url.startswith("postgres://"): url=url.replace("postgres://","postgresql+psycopg://",1)
app.config["SQLALCHEMY_DATABASE_URI"]=url or "sqlite:///maringa.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"]=False
db=SQLAlchemy(app);lm=LoginManager(app);lm.login_view="login";socketio=SocketIO(app,cors_allowed_origins=[])
STATUSES=["Aguardando separação","Em separação","Aguardando transferência","Em conferência","Aguardando etiqueta","Em embalagem","Pronto para envio","Enviado"]
class User(UserMixin,db.Model):
 id=db.Column(db.Integer,primary_key=True);username=db.Column(db.String(60),unique=True);name=db.Column(db.String(120));password_hash=db.Column(db.String(255));role=db.Column(db.String(20));active=db.Column(db.Boolean,default=True)
 def set_password(self,p): self.password_hash=generate_password_hash(p)
 def check_password(self,p): return check_password_hash(self.password_hash,p)
class Product(db.Model):
 id=db.Column(db.Integer,primary_key=True);code=db.Column(db.String(80),unique=True);name=db.Column(db.String(180));origin=db.Column(db.String(10));location=db.Column(db.String(180));active=db.Column(db.Boolean,default=True)
class Order(db.Model):
 id=db.Column(db.Integer,primary_key=True);external_code=db.Column(db.String(100),unique=True);customer_ref=db.Column(db.String(120),default="");due_at=db.Column(db.DateTime);priority=db.Column(db.String(20),default="Normal");status=db.Column(db.String(50),default=STATUSES[0]);notes=db.Column(db.Text,default="");created_by=db.Column(db.Integer,db.ForeignKey("user.id"));created_at=db.Column(db.DateTime,default=datetime.utcnow);updated_at=db.Column(db.DateTime,default=datetime.utcnow,onupdate=datetime.utcnow)
 items=db.relationship("OrderItem",cascade="all, delete-orphan",backref="order");events=db.relationship("OrderEvent",cascade="all, delete-orphan",backref="order")
class OrderItem(db.Model):
 id=db.Column(db.Integer,primary_key=True);order_id=db.Column(db.Integer,db.ForeignKey("order.id"));product_id=db.Column(db.Integer,db.ForeignKey("product.id"));product_code=db.Column(db.String(80));product_name=db.Column(db.String(180));quantity=db.Column(db.Integer,default=1);origin=db.Column(db.String(10));location=db.Column(db.String(180))
class OrderEvent(db.Model):
 id=db.Column(db.Integer,primary_key=True);order_id=db.Column(db.Integer,db.ForeignKey("order.id"));status=db.Column(db.String(50));user_id=db.Column(db.Integer,db.ForeignKey("user.id"));note=db.Column(db.String(300),default="");created_at=db.Column(db.DateTime,default=datetime.utcnow);user=db.relationship("User")
class PrintJob(db.Model):
 id=db.Column(db.Integer,primary_key=True);order_id=db.Column(db.Integer,db.ForeignKey("order.id"));document_type=db.Column(db.String(30));status=db.Column(db.String(30),default="Pendente");created_at=db.Column(db.DateTime,default=datetime.utcnow);order=db.relationship("Order")
@lm.user_loader
def load_user(uid): return db.session.get(User,int(uid))
def roles(*allowed):
 def deco(fn):
  @wraps(fn)
  def inner(*a,**k):
   if current_user.role not in allowed:return jsonify(error="Sem permissão."),403
   return fn(*a,**k)
  return inner
 return deco
def pack(o):
 return {"id":o.id,"code":o.external_code,"customer":o.customer_ref,"due_at":o.due_at.isoformat() if o.due_at else None,"priority":o.priority,"status":o.status,"notes":o.notes or "","created_at":o.created_at.isoformat(),"late":bool(o.due_at and o.due_at<datetime.utcnow() and o.status!="Enviado"),"items":[{"code":i.product_code,"name":i.product_name,"quantity":i.quantity,"origin":i.origin,"location":i.location} for i in o.items],"events":[{"status":e.status,"user":e.user.name if e.user else "Sistema","at":e.created_at.isoformat(),"note":e.note} for e in sorted(o.events,key=lambda x:x.created_at)]}
def push(o): socketio.emit("order_update",pack(o),room="staff")
@app.route("/")
def home():
 return redirect(url_for("login")) if not current_user.is_authenticated else render_template("index.html",user=current_user,statuses=STATUSES)
@app.route("/login",methods=["GET","POST"])
def login():
 if request.method=="POST":
  u=User.query.filter_by(username=request.form.get("username","").strip()).first()
  if u and u.active and u.check_password(request.form.get("password","")):login_user(u);return redirect(url_for("home"))
  flash("Usuário ou senha inválidos.")
 return render_template("login.html")
@app.post("/logout")
@login_required
def logout():logout_user();return redirect(url_for("login"))
@app.get("/api/orders")
@login_required
def orders():return jsonify([pack(o) for o in Order.query.order_by(Order.created_at.desc()).all()])
@app.post("/api/orders")
@login_required
@roles("admin","admin_ops")
def add_order():
 d=request.get_json(force=True);code=(d.get("code") or "").strip()
 if not code:return jsonify(error="Informe o número do pedido."),400
 if Order.query.filter_by(external_code=code).first():return jsonify(error="Pedido já cadastrado."),409
 items=d.get("items",[])
 if not items:return jsonify(error="Adicione ao menos um produto."),400
 due=None
 if d.get("due_at"):
  try:due=datetime.fromisoformat(d["due_at"].replace("Z","+00:00")).replace(tzinfo=None)
  except ValueError:return jsonify(error="Prazo inválido."),400
 o=Order(external_code=code,customer_ref=d.get("customer",""),due_at=due,priority=d.get("priority","Normal"),notes=d.get("notes",""),created_by=current_user.id);db.session.add(o);db.session.flush()
 for x in items:
  p=Product.query.filter_by(code=(x.get("code") or "").strip()).first()
  o.items.append(OrderItem(product_id=p.id if p else None,product_code=(x.get("code") or "").strip(),product_name=x.get("name") or (p.name if p else "Produto sem descrição"),quantity=max(1,int(x.get("quantity",1))),origin=x.get("origin") or (p.origin if p else "001"),location=x.get("location") or (p.location if p else "")))
 o.events.append(OrderEvent(status=o.status,user_id=current_user.id,note="Pedido cadastrado"));db.session.commit();push(o);return jsonify(pack(o)),201
@app.patch("/api/orders/<int:oid>/status")
@login_required
def status(oid):
 o=db.session.get(Order,oid);d=request.get_json(force=True)
 if not o:return jsonify(error="Pedido não encontrado."),404
 if d.get("status") not in STATUSES:return jsonify(error="Etapa inválida."),400
 o.status=d["status"];o.events.append(OrderEvent(status=o.status,user_id=current_user.id,note=d.get("note","")));db.session.commit();push(o);return jsonify(pack(o))
@app.get("/api/products")
@login_required
def products():return jsonify([{"id":p.id,"code":p.code,"name":p.name,"origin":p.origin,"location":p.location} for p in Product.query.filter_by(active=True).order_by(Product.name)])
@app.post("/api/products")
@login_required
@roles("admin","admin_ops")
def product_add():
 d=request.get_json(force=True);code=(d.get("code") or "").strip();name=(d.get("name") or "").strip()
 if not code or not name:return jsonify(error="Código e descrição são obrigatórios."),400
 if Product.query.filter_by(code=code).first():return jsonify(error="Código já cadastrado."),409
 p=Product(code=code,name=name,origin=d.get("origin","001"),location=d.get("location",""));db.session.add(p);db.session.commit()
 return jsonify({"id":p.id,"code":p.code,"name":p.name,"origin":p.origin,"location":p.location}),201
@app.get("/api/print-queue")
@login_required
def print_list():return jsonify([{"id":j.id,"order":j.order.external_code,"type":j.document_type,"status":j.status,"created_at":j.created_at.isoformat()} for j in PrintJob.query.order_by(PrintJob.created_at.desc())])
@app.post("/api/print-queue")
@login_required
def print_add():
 d=request.get_json(force=True);o=db.session.get(Order,int(d.get("order_id",0)))
 if not o:return jsonify(error="Pedido não encontrado."),404
 if d.get("type") not in ["Etiqueta","Nota fiscal"]:return jsonify(error="Tipo inválido."),400
 j=PrintJob(order_id=o.id,document_type=d["type"]);db.session.add(j);db.session.commit();socketio.emit("print_update",{"id":j.id},room="staff");return jsonify(id=j.id,status=j.status),201
@app.patch("/api/print-queue/<int:jid>")
@login_required
def print_done(jid):
 j=db.session.get(PrintJob,jid)
 if not j:return jsonify(error="Item não encontrado."),404
 j.status="Impresso";db.session.commit();socketio.emit("print_update",{"id":j.id},room="staff");return jsonify(status=j.status)
@app.get("/api/dashboard")
@login_required
def dashboard():
 os_=Order.query.all();today=date.today();active=[o for o in os_ if o.status!="Enviado"];counts={s:sum(o.status==s for o in os_) for s in STATUSES};dur={}
 for o in os_:
  ev=sorted(o.events,key=lambda e:e.created_at)
  for a,b in zip(ev,ev[1:]):dur.setdefault(b.status,[]).append((b.created_at-a.created_at).total_seconds()/60)
 return jsonify(total=len(os_),today=sum(o.created_at.date()==today for o in os_),upcoming=sum(bool(o.due_at and o.due_at.date()>today) for o in os_),late=sum(bool(o.due_at and o.due_at.date()<today) for o in active),counts=counts,averages={k:round(sum(v)/len(v),1) for k,v in dur.items() if v})
@socketio.on("connect")
def connected():
 if current_user.is_authenticated:join_room("staff")
def seed():
 if not User.query.count():
  for username,name,pw,role in [("admin","Administrador","Admin123!","admin"),("caio","Caio","Caio123!","admin_ops"),("operacao","Operação","Operacao123!","operator")]:
   u=User(username=username,name=name,role=role);u.set_password(pw);db.session.add(u)
 if not Product.query.count():
  db.session.add_all([Product(code="DEMO-001",name="Pastilha de freio dianteira",origin="001",location="Rua 02 / Estante 03"),Product(code="DEMO-002",name="Filtro de óleo",origin="006",location="Rua 05 / Estante 01")])
 if not Order.query.count():
  o=Order(external_code="DEMO-ML-1001",customer_ref="Pedido demonstrativo",priority="Alta",due_at=datetime.utcnow());db.session.add(o);db.session.flush();o.items.append(OrderItem(product_code="DEMO-001",product_name="Pastilha de freio dianteira",quantity=2,origin="001",location="Rua 02 / Estante 03"));o.events.append(OrderEvent(status=o.status,note="Demonstração"))
 db.session.commit()
with app.app_context():db.create_all();seed()
if __name__=="__main__":socketio.run(app,host="0.0.0.0",port=int(os.getenv("PORT",5000)),debug=False)
