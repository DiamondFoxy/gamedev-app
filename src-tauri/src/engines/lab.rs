use super::{launch_project,validate_engine,Engine};
use std::{fs,io::Write,path::{Path,PathBuf},time::{SystemTime,UNIX_EPOCH}};

fn project_root(engine:Engine, project:&Path)->Result<PathBuf,String>{
 let project=project.canonicalize().map_err(|_|"The linked project no longer exists.")?;
 match engine {
  Engine::Unity if project.join("Assets").is_dir() && project.join("ProjectSettings/ProjectVersion.txt").is_file()=>Ok(project),
  Engine::Unreal if project.is_file() && project.extension().and_then(|ext|ext.to_str()).is_some_and(|ext|ext.eq_ignore_ascii_case("uproject"))=>
   project.parent().map(Path::to_path_buf).ok_or_else(||"The Unreal project folder is invalid.".into()),
  Engine::Godot if project.join("project.godot").is_file()=>Ok(project),
  _=>Err("Choose a valid project in Engine Connect.".into()),
 }
}

#[tauri::command]
pub fn send_lab_script(engine:Engine,path:String,project:String,language:String,source:String)->Result<String,String>{
 if source.trim().is_empty() || source.len()>30_000{return Err("Enter a script below 30,000 characters.".into());}
 let executable=validate_engine(engine,path)?;
 let root=project_root(engine,Path::new(&project))?;
 let (folder,extension)=match(engine,language.as_str()){
  (Engine::Unity,"csharp")=>("Assets/LearningLab","cs"),
  (Engine::Unreal,"cpp")=>("LearningLab","cpp"),
  (Engine::Unreal,"blueprint")=>("LearningLab","txt"),
  (Engine::Godot,"gdscript")=>("learning_lab","gd"),
  _=>return Err("The script language does not match the linked engine.".into()),
 };
 let directory=root.join(folder);
 let mut ancestor=root.clone();
 for part in Path::new(folder).components(){
  ancestor.push(part.as_os_str());
  if let Ok(existing)=ancestor.canonicalize(){
   if !existing.starts_with(&root){return Err("The script directory points outside the project.".into());}
  }
 }
 fs::create_dir_all(&directory).map_err(|e|e.to_string())?;
 let directory=directory.canonicalize().map_err(|e|e.to_string())?;
 if !directory.starts_with(&root){return Err("The script directory points outside the project.".into());}
 let stamp=SystemTime::now().duration_since(UNIX_EPOCH).map_err(|e|e.to_string())?.as_millis();
 let class=if engine==Engine::Unity{
  source.split_whitespace().zip(source.split_whitespace().skip(1))
   .find(|(keyword,_)|*keyword=="class")
   .map(|(_,name)|name.trim_end_matches([':', '{']))
   .filter(|name|!name.is_empty()&&name.len()<=70&&name.chars().next().is_some_and(|first|first=='_'||first.is_ascii_alphabetic())&&name.chars().all(|c|c=='_'||c.is_ascii_alphanumeric()))
 }else{None};
 let name=class.map(str::to_owned).unwrap_or_else(||format!("learning_lab_{stamp}"));
 let target=directory.join(format!("{name}.{extension}"));
 let mut file=fs::OpenOptions::new().create_new(true).write(true).open(&target)
  .map_err(|error|format!("Could not create the script without overwriting an existing file: {error}"))?;
 file.write_all(source.as_bytes()).map_err(|e|e.to_string())?;
 drop(file);
 if let Err(error)=launch_project(engine,executable.path,project){
  return Err(format!("Saved {}. Could not open the editor: {error}",target.display()));
 }
 Ok(target.display().to_string())
}

